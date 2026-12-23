/* ============================================================
   Everything the family does together: goals, streaks, the reward
   trail, votes, cheers, the newspaper, game saves, and the shared
   spelling and math memory.

   The goal rules themselves live in goals-core.js. This file loads
   the rows, runs the rules, writes down what was newly earned, and
   answers requests. `lib` is the Worker's own toolkit (query, json,
   err, withUser, getMembership, requireParentSession, resolveTimeZone).
============================================================ */
import { computeBoard, mondayOf, addDays, weekday } from './goals-core.js';
import { headlineFor } from './headlines.js';
import { pickRound, reviewDate, openLevel } from './spelling-core.js';

const UUID = /^[0-9a-f-]{36}$/i;
const DAY  = /^\d{4}-\d{2}-\d{2}$/;
const CHEERS = ['👏', '🎉', '💪', '🔥', '⭐', '❤️'];
const GIFTS  = ['treat', 'ball', 'balloon', 'flower', 'cookie'];
const REWARD_OPTIONS = [
  { key: 'theater', label: 'Movie theater trip', icon: '🎬' },
  { key: 'home',    label: 'Family party and movie at home', icon: '🍿' },
];

export function createFamily(lib) {
  const { query, json, err, withUser, getMembership, requireParentSession, resolveTimeZone } = lib;

  const cleanLine = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const day = v => String(v).slice(0, 10);

  async function familySettings(env, familyId) {
    const r = await query(env,
      `SELECT timezone, start_date::text AS start_date, reward_days, paper_name FROM goal_settings WHERE family_id = $1`, [familyId]);
    if (r.rows?.[0]) return r.rows[0];
    await query(env, `INSERT INTO goal_settings (family_id) VALUES ($1) ON CONFLICT DO NOTHING`, [familyId]);
    return (await query(env,
      `SELECT timezone, start_date::text AS start_date, reward_days, paper_name FROM goal_settings WHERE family_id = $1`, [familyId])).rows[0];
  }

  /* ── News ──────────────────────────────────────────────────── */
  async function addNews(env, familyId, userId, name, kind, data, dedupe) {
    const item = headlineFor(kind, name, data);
    if (!item) return;
    await query(env,
      `INSERT INTO news_items (family_id, user_id, kind, headline, body, data, dedupe_key)
       VALUES ($1,$2,$3,$4,$5,$6::jsonb,$7) ON CONFLICT (family_id, dedupe_key) DO NOTHING`,
      [familyId, userId, kind, item.headline.slice(0, 160), item.body.slice(0, 400), JSON.stringify(data || {}), dedupe.slice(0, 200)]);
  }

  /* ── The board: load, compute, bank what is new ────────────── */
  async function loadBoard(env, family) {
    const settings = await familySettings(env, family.id);
    const nowR = await query(env,
      `SELECT (NOW() AT TIME ZONE $1)::date::text AS today`, [settings.timezone]);
    const today = nowR.rows[0].today;
    const start = day(settings.start_date);
    const from  = addDays(mondayOf(today), -7);

    const [peopleR, workR, offR, doneR, famR] = await Promise.all([
      query(env, `
        SELECT u.id, u.display_name, u.email, t.tool_slug, t.minutes
          FROM family_members fm
          JOIN users u ON u.id = fm.user_id
          LEFT JOIN learner_targets t ON t.user_id = u.id
         WHERE fm.family_id = $1 AND fm.role = 'learner'
         ORDER BY u.display_name, t.tool_slug`, [family.id]),
      query(env, `
        SELECT m.user_id, m.tool_slug, (m.started_at AT TIME ZONE $2)::date::text AS d, SUM(m.work_seconds)::int AS secs
          FROM module_sessions m
          JOIN family_members fm ON fm.user_id = m.user_id AND fm.role = 'learner'
         WHERE fm.family_id = $1 AND m.started_at >= ($3::date - 1)
         GROUP BY 1, 2, 3`, [family.id, settings.timezone, from]),
      query(env, `SELECT id, user_id, d::text AS d, reason FROM goal_days_off WHERE family_id = $1 AND d >= $2::date`, [family.id, start]),
      query(env, `
        SELECT g.user_id, g.d::text AS d FROM goal_days g
          JOIN family_members fm ON fm.user_id = g.user_id AND fm.role = 'learner'
         WHERE fm.family_id = $1 AND g.d >= $2::date`, [family.id, start]),
      query(env, `SELECT d::text AS d FROM family_goal_days WHERE family_id = $1 AND d >= $2::date`, [family.id, start]),
    ]);

    const people = new Map();
    for (const r of peopleR.rows || []) {
      if (!people.has(r.id)) people.set(r.id, {
        id: r.id, name: (r.display_name || r.email.split('@')[0]).trim(),
        targets: {}, seconds: {}, off: new Set(), recorded: new Set(),
      });
      if (r.tool_slug) people.get(r.id).targets[r.tool_slug] = Number(r.minutes);
    }
    for (const r of workR.rows || []) {
      const p = people.get(r.user_id); if (!p) continue;
      (p.seconds[r.tool_slug] ||= {})[r.d] = Number(r.secs);
    }
    const offAll = new Set();
    for (const r of offR.rows || []) {
      if (r.user_id) people.get(r.user_id)?.off.add(r.d); else offAll.add(r.d);
    }
    for (const r of doneR.rows || []) people.get(r.user_id)?.recorded.add(r.d);

    const board = computeBoard({
      today, start, offAll, learners: [...people.values()],
      familyRecorded: new Set((famR.rows || []).map(r => r.d)),
    });
    return { board, people, settings, today, start, daysOff: offR.rows || [] };
  }

  // Writes down anything newly finished. Every insert is ON CONFLICT DO
  // NOTHING, so two tablets finishing at once cannot double an award.
  async function bankBoard(env, family, loaded) {
    const { board, people, settings } = loaded;
    const jobs = [];
    for (const l of board.learners) {
      const name = people.get(l.id).name;
      for (const d of l.newDays) {
        jobs.push(query(env, `INSERT INTO goal_days (user_id, d) VALUES ($1,$2::date) ON CONFLICT DO NOTHING`, [l.id, d]));
      }
      for (const w of l.perfectWeeks) {
        jobs.push((async () => {
          const r = await query(env,
            `INSERT INTO screen_tickets (user_id, week_start) VALUES ($1,$2::date)
             ON CONFLICT (user_id, week_start) DO NOTHING RETURNING id`, [l.id, w]);
          if (r.rows?.length) await addNews(env, family.id, l.id, name, 'perfect_week', { week: w }, `perfect:${l.id}:${w}`);
        })());
      }
      if (l.newDays.length && l.streak >= 5 && l.streak % 5 === 0) {
        jobs.push(addNews(env, family.id, l.id, name, 'streak', { days: l.streak }, `streak:${l.id}:${l.streak}:${loaded.today}`));
      }
    }
    for (const d of board.newFamilyDays) {
      jobs.push(query(env, `INSERT INTO family_goal_days (family_id, d) VALUES ($1,$2::date) ON CONFLICT DO NOTHING`, [family.id, d]));
    }
    await Promise.all(jobs);

    // The trail. Each reward spends its own number of days, so changing
    // the length later never takes back a reward already reached.
    const rewardsR = await query(env, `SELECT n, days, reached_at, enjoyed_at FROM family_rewards WHERE family_id = $1 ORDER BY n`, [family.id]);
    const rewards = rewardsR.rows || [];
    let spent = rewards.reduce((a, r) => a + Number(r.days), 0);
    const goal = Number(settings.reward_days);
    if (board.familyDays - spent >= goal) {
      const n = rewards.length + 1;
      const r = await query(env,
        `INSERT INTO family_rewards (family_id, n, days) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING RETURNING n, days, reached_at, enjoyed_at`,
        [family.id, n, goal]);
      if (r.rows?.length) {
        rewards.push(r.rows[0]);
        spent += goal;
        await query(env,
          `INSERT INTO polls (family_id, kind, ref, title, options) VALUES ($1,'reward',$2,'Pick your family movie reward',$3::jsonb)
           ON CONFLICT DO NOTHING`, [family.id, String(n), JSON.stringify(REWARD_OPTIONS)]);
        await addNews(env, family.id, null, family.name, 'reward_reached', { days: goal }, `reward:${n}`);
      }
    } else if (board.newFamilyDays.length) {
      const at = board.familyDays - spent;
      if (at > 0 && at % 5 === 0) {
        await addNews(env, family.id, null, family.name, 'trail', { at, goal }, `trail:${rewards.length + 1}:${at}`);
      }
    }
    return { rewards, at: Math.max(0, board.familyDays - spent), goal };
  }

  const learnerView = (l, person, tools) => ({
    id: l.id, name: person.name, streak: l.streak, week: l.week, off: l.off,
    is_school_day: l.isSchoolDay, day_complete: l.dayComplete, owed_seconds: l.owedSeconds,
    subjects: l.subjects.map(s => ({ ...s, ...(tools.get(s.slug) || {}) }))
      .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0)),
  });

  async function toolMap(env) {
    const r = await query(env, `SELECT slug, name, glyph, accent, url, sort_order FROM tools`);
    return new Map((r.rows || []).map(t => [t.slug, t]));
  }

  /* ── Votes ─────────────────────────────────────────────────── */
  async function pollView(env, poll, userId) {
    const v = await query(env,
      `SELECT v.user_id, v.choice, u.display_name FROM poll_votes v JOIN users u ON u.id = v.user_id WHERE v.poll_id = $1`, [poll.id]);
    return {
      id: poll.id, kind: poll.kind, title: poll.title, options: poll.options, status: poll.status, winner: poll.winner,
      my_vote: (v.rows || []).find(x => x.user_id === userId)?.choice || null,
      votes: (v.rows || []).map(x => ({ name: x.display_name, choice: x.choice })),
    };
  }

  async function closePoll(env, family, poll, winner) {
    await query(env, `UPDATE polls SET status = 'closed', winner = $2, closed_at = NOW() WHERE id = $1`, [poll.id, winner]);
    const label = (poll.options.find(o => o.key === winner) || {}).label || winner;
    if (poll.kind === 'paper_name') {
      await query(env, `UPDATE goal_settings SET paper_name = $2 WHERE family_id = $1`, [family.id, label]);
      await addNews(env, family.id, null, family.name, 'paper_named', { name: label }, `paper_name:${label}`);
    } else {
      await addNews(env, family.id, null, family.name, 'reward_chosen', { choice: label }, `reward_choice:${poll.ref}`);
    }
  }

  async function handleVote(request, env, pollId) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      if (!family) return err(request, 'You are not in a family yet.');
      const p = (await query(env, `SELECT * FROM polls WHERE id = $1 AND family_id = $2`, [pollId, family.id])).rows?.[0];
      if (!p) return err(request, 'That vote was not found.', 404);
      if (p.status === 'closed') return err(request, 'That vote is already decided.', 409);
      const { choice } = await request.json().catch(() => ({}));
      if (!p.options.some(o => o.key === choice)) return err(request, 'Pick one of the choices.');

      if (family.role === 'parent') {
        if (p.status !== 'tie') return err(request, 'The kids are still voting.', 409);
        await closePoll(env, family, p, choice);
      } else {
        await query(env,
          `INSERT INTO poll_votes (poll_id, user_id, choice) VALUES ($1,$2,$3)
           ON CONFLICT (poll_id, user_id) DO UPDATE SET choice = EXCLUDED.choice, voted_at = NOW()`,
          [p.id, session.user_id, choice]);
        const c = await query(env, `
          SELECT (SELECT COUNT(*)::int FROM family_members WHERE family_id = $2 AND role = 'learner') AS voters,
                 (SELECT json_agg(json_build_object('choice', choice, 'n', n)) FROM
                   (SELECT choice, COUNT(*)::int AS n FROM poll_votes WHERE poll_id = $1 GROUP BY choice) x) AS tally`,
          [p.id, family.id]);
        const tally = (c.rows[0].tally || []).sort((a, b) => b.n - a.n);
        const cast = tally.reduce((a, t) => a + t.n, 0);
        if (cast >= Number(c.rows[0].voters)) {
          if (tally.length > 1 && tally[0].n === tally[1].n) {
            await query(env, `UPDATE polls SET status = 'tie' WHERE id = $1`, [p.id]);
          } else {
            await closePoll(env, family, p, tally[0].choice);
          }
        } else if (p.status === 'tie') {
          await query(env, `UPDATE polls SET status = 'open' WHERE id = $1`, [p.id]);
        }
      }
      const fresh = (await query(env, `SELECT * FROM polls WHERE id = $1`, [p.id])).rows[0];
      return json(request, { poll: await pollView(env, fresh, session.user_id) });
    });
  }

  // One name idea per kid while the newspaper vote is open.
  async function handleSuggest(request, env, pollId) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      const p = family && (await query(env,
        `SELECT * FROM polls WHERE id = $1 AND family_id = $2 AND kind = 'paper_name' AND status <> 'closed'`, [pollId, family.id])).rows?.[0];
      if (!p) return err(request, 'That vote was not found.', 404);
      const name = cleanLine((await request.json().catch(() => ({}))).name, 40);
      if (name.length < 3) return err(request, 'Type a name for the paper.');
      const options = p.options.filter(o => o.by !== session.user_id);
      if (options.some(o => o.label.toLowerCase() === name.toLowerCase())) return err(request, 'That name is already on the list.');
      const old = p.options.find(o => o.by === session.user_id);
      const key = 'idea-' + session.user_id.slice(0, 8);
      options.push({ key, label: name, by: session.user_id });
      if (old) await query(env, `DELETE FROM poll_votes WHERE poll_id = $1 AND choice = $2`, [p.id, key]);
      await query(env, `UPDATE polls SET options = $2::jsonb WHERE id = $1`, [p.id, JSON.stringify(options)]);
      return json(request, { poll: await pollView(env, { ...p, options }, session.user_id) });
    });
  }

  /* ── GET /goals — the Bridge board ─────────────────────────── */
  async function handleGoals(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      if (!family) return json(request, { learners: [] });
      const loaded = await loadBoard(env, family);
      const trail = await bankBoard(env, family, loaded);
      const [tools, ticketsR, cheersR, pollR] = await Promise.all([
        toolMap(env),
        query(env, `
          SELECT s.id, s.user_id, s.week_start::text AS week_start, s.minutes, s.used_at FROM screen_tickets s
            JOIN family_members fm ON fm.user_id = s.user_id WHERE fm.family_id = $1 ORDER BY s.week_start`, [family.id]),
        query(env, `
          SELECT c.id, c.item, u.display_name AS from_name FROM family_cheers c JOIN users u ON u.id = c.from_user
           WHERE c.to_user = $1 AND c.kind = 'cheer' AND c.seen_at IS NULL ORDER BY c.id LIMIT 20`, [session.user_id]),
        query(env, `SELECT * FROM polls WHERE family_id = $1 AND kind = 'reward' ORDER BY created_at DESC LIMIT 1`, [family.id]),
      ]);
      if (cheersR.rows?.length) {
        await query(env, `UPDATE family_cheers SET seen_at = NOW() WHERE to_user = $1 AND kind = 'cheer' AND seen_at IS NULL`, [session.user_id]);
      }
      const tickets = ticketsR.rows || [];
      const last = trail.rewards[trail.rewards.length - 1] || null;
      const poll = pollR.rows?.[0] && last && !last.enjoyed_at ? await pollView(env, pollR.rows[0], session.user_id) : null;
      const isParent = family.role === 'parent';
      return json(request, {
        today: loaded.today, weekday: weekday(loaded.today), start_date: loaded.start,
        me: session.user_id, is_parent: isParent,
        learners: loaded.board.learners.map(l => ({
          ...learnerView(l, loaded.people.get(l.id), tools),
          tickets: tickets.filter(t => t.user_id === l.id && !t.used_at).map(t => ({ id: t.id, minutes: t.minutes, week_start: t.week_start })),
        })),
        trail: { at: trail.at, goal: trail.goal, family_days: loaded.board.familyDays, done_today: loaded.board.familyDoneToday,
                 rewards_reached: trail.rewards.length, waiting: last && !last.enjoyed_at ? last.n : null },
        poll, cheers: cheersR.rows || [],
        ...(isParent ? { days_off: loaded.daysOff.filter(d => d.d >= loaded.today).map(d => ({ id: d.id, d: d.d, reason: d.reason,
          user_id: d.user_id, name: d.user_id ? loaded.people.get(d.user_id)?.name : 'Everyone' })) } : {}),
      });
    });
  }

  /* ── The heartbeat: time on screen, and work time ──────────── */
  const BEAT_WINDOW_SECONDS = 150;   // a longer gap than this starts a new visit
  const BEAT_MAX_CREDIT     = 75;    // the most a single beat can be worth

  // The page says how much of the last stretch was real work; the server
  // never credits more than the time that actually passed on its clock.
  async function handleBeat(request, env) {
    return withUser(request, env, async (session) => {
      const body = await request.json().catch(() => ({}));
      const slug = String(body.tool || '').trim();
      if (!/^[a-z0-9-]{1,40}$/.test(slug)) return err(request, 'Unknown module.');
      const work = Math.max(0, Math.min(BEAT_MAX_CREDIT, Math.round(Number(body.work) || 0)));
      const r = await query(env, `
        WITH open_visit AS (
          SELECT id FROM module_sessions
           WHERE user_id = $1 AND tool_slug = $2
             AND last_beat_at > NOW() - make_interval(secs => $3::int)
           ORDER BY last_beat_at DESC LIMIT 1
        ), extended AS (
          UPDATE module_sessions m
             SET seconds      = m.seconds + LEAST(EXTRACT(EPOCH FROM (NOW() - m.last_beat_at))::int, $4::int),
                 work_seconds = m.work_seconds + LEAST(EXTRACT(EPOCH FROM (NOW() - m.last_beat_at))::int + 1, $5::int),
                 last_beat_at = NOW()
            FROM open_visit o WHERE m.id = o.id
          RETURNING m.id, m.seconds
        ), opened AS (
          INSERT INTO module_sessions (user_id, tool_slug)
          SELECT $1, t.slug FROM tools t
           WHERE t.slug = $2 AND NOT EXISTS (SELECT 1 FROM open_visit)
          RETURNING id, seconds
        )
        SELECT id, seconds FROM extended UNION ALL SELECT id, seconds FROM opened`,
        [session.user_id, slug, BEAT_WINDOW_SECONDS, BEAT_MAX_CREDIT, work]);

      const out = { ok: !!r.rows?.[0], seconds: Number(r.rows?.[0]?.seconds || 0), goal: null };
      const family = await getMembership(env, session.user_id);
      if (family?.role === 'learner') {
        const loaded = await loadBoard(env, family);
        const mine = loaded.board.learners.find(l => l.id === session.user_id);
        if (mine?.hasTargets) {
          await bankBoard(env, family, loaded);
          const tools = await toolMap(env);
          const v = learnerView(mine, loaded.people.get(mine.id), tools);
          out.goal = { today: loaded.today, is_school_day: v.is_school_day, subjects: v.subjects,
                       day_complete: v.day_complete, owed_seconds: v.owed_seconds, streak: v.streak,
                       family_done: loaded.board.familyDoneToday };
        }
      }
      return json(request, out);
    });
  }

  async function handleCheer(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      const body = await request.json().catch(() => ({}));
      if (!family || !UUID.test(body.to || '') || body.to === session.user_id) return err(request, 'Pick someone to cheer for.');
      if (!CHEERS.includes(body.item)) return err(request, 'Pick a cheer.');
      const r = await query(env, `
        INSERT INTO family_cheers (family_id, from_user, to_user, kind, item)
        SELECT $1, $2, fm.user_id, 'cheer', $4 FROM family_members fm
         WHERE fm.family_id = $1 AND fm.user_id = $3
           AND (SELECT COUNT(*) FROM family_cheers WHERE from_user = $2 AND to_user = $3 AND created_at > NOW() - INTERVAL '1 hour') < 10
        RETURNING id`, [family.id, session.user_id, body.to, body.item]);
      if (!r.rows?.length) return err(request, 'That is plenty of cheering for one hour!', 429);
      return json(request, { ok: true });
    });
  }

  /* ── Parent controls ───────────────────────────────────────── */
  async function handleGoalSettings(request, env) {
    const gate = await requireParentSession(request, env);
    if (gate.error) return gate.error;
    const { family } = gate;
    const settings = await familySettings(env, family.id);
    if (request.method === 'GET') {
      const [t, tools] = await Promise.all([
        query(env, `
          SELECT u.id, u.display_name, u.email, COALESCE(json_object_agg(t.tool_slug, t.minutes) FILTER (WHERE t.tool_slug IS NOT NULL), '{}') AS targets
            FROM family_members fm JOIN users u ON u.id = fm.user_id LEFT JOIN learner_targets t ON t.user_id = u.id
           WHERE fm.family_id = $1 AND fm.role = 'learner' GROUP BY u.id ORDER BY u.display_name`, [family.id]),
        query(env, `SELECT slug, name FROM tools WHERE slug IN ('spanish-tutor','essay-coach','math-facts','spelling-drill','typing-trainer') ORDER BY sort_order`),
      ]);
      return json(request, { start_date: day(settings.start_date), reward_days: settings.reward_days, timezone: settings.timezone,
        tools: tools.rows || [], learners: (t.rows || []).map(l => ({ id: l.id, name: l.display_name || l.email, targets: l.targets })) });
    }
    const body = await request.json().catch(() => ({}));
    if (body.reward_days !== undefined || body.start_date !== undefined || body.timezone !== undefined) {
      const n = Math.round(Number(body.reward_days ?? settings.reward_days));
      const s = String(body.start_date ?? day(settings.start_date));
      if (!(n >= 1 && n <= 200)) return err(request, 'Reward days must be between 1 and 200.');
      if (!DAY.test(s)) return err(request, 'That start date is not a date.');
      const tz = body.timezone === undefined ? settings.timezone : await resolveTimeZone(env, body.timezone);
      await query(env, `UPDATE goal_settings SET reward_days = $2, start_date = $3::date, timezone = $4 WHERE family_id = $1`, [family.id, n, s, tz]);
    }
    if (Array.isArray(body.learners)) {
      const members = new Set(((await query(env, `SELECT user_id FROM family_members WHERE family_id = $1 AND role = 'learner'`, [family.id])).rows || []).map(r => r.user_id));
      for (const l of body.learners) {
        if (!members.has(l?.id)) continue;
        for (const [slug, min] of Object.entries(l.targets || {})) {
          const m = Math.round(Number(min) || 0);
          if (m <= 0) await query(env, `DELETE FROM learner_targets WHERE user_id = $1 AND tool_slug = $2`, [l.id, slug]);
          else await query(env, `
            INSERT INTO learner_targets (user_id, tool_slug, minutes) SELECT $1, t.slug, $3 FROM tools t WHERE t.slug = $2
            ON CONFLICT (user_id, tool_slug) DO UPDATE SET minutes = EXCLUDED.minutes, updated_at = NOW()`, [l.id, slug, Math.min(240, m)]);
        }
      }
    }
    return json(request, { ok: true });
  }

  async function handleDayOff(request, env, id) {
    const gate = await requireParentSession(request, env);
    if (gate.error) return gate.error;
    const { family } = gate;
    if (id) {
      await query(env, `DELETE FROM goal_days_off WHERE id = $1 AND family_id = $2`, [id, family.id]);
      return json(request, { ok: true });
    }
    const body = await request.json().catch(() => ({}));
    const from = String(body.from || ''), to = String(body.to || body.from || '');
    if (!DAY.test(from) || !DAY.test(to) || to < from) return err(request, 'Pick a day.');
    if (addDays(from, 120) < to) return err(request, 'That is more than four months. Pick a shorter stretch.');
    const who = body.user_id && UUID.test(body.user_id) ? body.user_id : null;
    if (who) {
      const m = await query(env, `SELECT 1 FROM family_members WHERE family_id = $1 AND user_id = $2`, [family.id, who]);
      if (!m.rows?.length) return err(request, 'That learner is not in your family.', 403);
    }
    await query(env, `
      INSERT INTO goal_days_off (family_id, user_id, d, reason)
      SELECT $1, $2::uuid, g::date, $5 FROM generate_series($3::date, $4::date, '1 day') g WHERE EXTRACT(ISODOW FROM g) < 6
      ON CONFLICT DO NOTHING`, [family.id, who, from, to, cleanLine(body.reason, 60)]);
    return json(request, { ok: true });
  }

  async function handleTicket(request, env, id) {
    const gate = await requireParentSession(request, env);
    if (gate.error) return gate.error;
    const { used } = await request.json().catch(() => ({}));
    const r = await query(env, `
      UPDATE screen_tickets SET used_at = CASE WHEN $3::boolean THEN NOW() ELSE NULL END
       WHERE id = $1 AND user_id IN (SELECT user_id FROM family_members WHERE family_id = $2) RETURNING id`,
      [id, gate.family.id, used !== false]);
    if (!r.rows?.length) return err(request, 'Ticket not found.', 404);
    return json(request, { ok: true });
  }

  async function handleRewardEnjoyed(request, env, n) {
    const gate = await requireParentSession(request, env);
    if (gate.error) return gate.error;
    await query(env, `UPDATE family_rewards SET enjoyed_at = NOW() WHERE family_id = $1 AND n = $2 AND enjoyed_at IS NULL`, [gate.family.id, Number(n)]);
    return json(request, { ok: true });
  }

  /* ── The newspaper ─────────────────────────────────────────── */
  async function paperPoll(env, family) {
    const q = `SELECT * FROM polls WHERE family_id = $1 AND kind = 'paper_name' ORDER BY created_at DESC LIMIT 1`;
    let p = (await query(env, q, [family.id])).rows?.[0];
    if (!p) {
      const last = String(family.name || 'Family').replace(/\b(the|family|class)\b/gi, '').trim() || 'Family';
      const options = ['Chronicle', 'Comet', 'Bugle', 'Gazette'].map(w => ({ key: w.toLowerCase(), label: `The ${last} ${w}` }));
      await query(env, `INSERT INTO polls (family_id, kind, title, options) VALUES ($1,'paper_name','Name our newspaper',$2::jsonb) ON CONFLICT DO NOTHING`,
        [family.id, JSON.stringify(options)]);
      p = (await query(env, q, [family.id])).rows[0];
    }
    return p;
  }

  const STORY_COLUMNS = `
    e.id, e.published_at, e.adaptive_score, e.picture_caption, e.picture IS NOT NULL AS has_picture,
    e.user_id, u.display_name AS author, a.title, a.prompt`;

  async function handlePaper(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      if (!family) return err(request, 'You are not in a family yet.');
      const settings = await familySettings(env, family.id);
      const tz = settings.timezone;
      const today = (await query(env, `SELECT (NOW() AT TIME ZONE $1)::date::text AS t`, [tz])).rows[0].t;
      const asked = new URL(request.url).searchParams.get('week');
      const week = mondayOf(DAY.test(asked || '') && asked <= today ? asked : today);
      const args = [family.id, tz, week];
      const inWeek = col => `(${col} AT TIME ZONE $2)::date BETWEEN $3::date AND $3::date + 6`;

      const [storiesR, newsR, weeksR, poll] = await Promise.all([
        query(env, `
          SELECT ${STORY_COLUMNS}, e.original_text, e.picture
            FROM essays e JOIN essay_assignments a ON a.id = e.assignment_id JOIN users u ON u.id = e.user_id
           WHERE a.family_id = $1 AND e.published_at IS NOT NULL AND ${inWeek('e.published_at')}
           ORDER BY e.published_at DESC`, args),
        query(env, `
          SELECT id, user_id, kind, headline, body, data, created_at FROM news_items
           WHERE family_id = $1 AND hidden_at IS NULL AND ${inWeek('created_at')} ORDER BY created_at DESC LIMIT 60`, args),
        query(env, `
          SELECT week::text AS week, SUM(stories)::int AS stories, SUM(items)::int AS items FROM (
            SELECT date_trunc('week', e.published_at AT TIME ZONE $2)::date AS week, 1 AS stories, 0 AS items
              FROM essays e JOIN essay_assignments a ON a.id = e.assignment_id WHERE a.family_id = $1 AND e.published_at IS NOT NULL
            UNION ALL
            SELECT date_trunc('week', created_at AT TIME ZONE $2)::date, 0, 1 FROM news_items WHERE family_id = $1 AND hidden_at IS NULL
          ) x GROUP BY week ORDER BY week DESC LIMIT 60`, [family.id, tz]),
        paperPoll(env, family),
      ]);
      return json(request, {
        name: settings.paper_name, family: family.name, today, week, is_parent: family.role === 'parent', me: session.user_id,
        // A kid sees every sibling's story but only their own score.
        stories: (storiesR.rows || []).map(s => ({ ...s, adaptive_score: s.user_id === session.user_id || family.role === 'parent' ? s.adaptive_score : null })),
        news: newsR.rows || [], editions: weeksR.rows || [],
        poll: poll.status === 'closed' ? null : await pollView(env, poll, session.user_id),
      });
    });
  }

  async function handleHeadlines(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      if (!family) return json(request, { stories: [], news: [] });
      const settings = await familySettings(env, family.id);
      const [s, n, poll] = await Promise.all([
        query(env, `
          SELECT ${STORY_COLUMNS}, left(e.original_text, 260) AS excerpt, e.picture
            FROM essays e JOIN essay_assignments a ON a.id = e.assignment_id JOIN users u ON u.id = e.user_id
           WHERE a.family_id = $1 AND e.published_at IS NOT NULL ORDER BY e.published_at DESC LIMIT 1`, [family.id]),
        query(env, `SELECT id, kind, headline, data, created_at FROM news_items WHERE family_id = $1 AND hidden_at IS NULL ORDER BY created_at DESC LIMIT 5`, [family.id]),
        paperPoll(env, family),
      ]);
      const story = s.rows?.[0] || null;
      if (story) delete story.adaptive_score;
      return json(request, { name: settings.paper_name, family: family.name, story, news: n.rows || [],
        poll_open: poll.status !== 'closed' });
    });
  }

  async function handleHideNews(request, env, id) {
    const gate = await requireParentSession(request, env);
    if (gate.error) return gate.error;
    await query(env, `UPDATE news_items SET hidden_at = NOW() WHERE id = $1 AND family_id = $2`, [id, gate.family.id]);
    return json(request, { ok: true });
  }

  // Games report what happened; the words are always ours. The headline
  // is built from a template, so a tablet cannot print anything it likes.
  const GAME_NEWS = new Set(['pet_hatched', 'pet_trick', 'pet_show', 'pet_photo', 'food_venue', 'food_recipe', 'food_critic',
    'math_world', 'math_boss', 'math_gold', 'math_record', 'invaders_level',
    'typing_boss', 'typing_lantern', 'typing_speed']);
  async function handleGameNews(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      const body = await request.json().catch(() => ({}));
      if (!family || !GAME_NEWS.has(body.kind)) return err(request, 'Nothing to report.');
      const raw = body.data && typeof body.data === 'object' ? body.data : {};
      const data = {};
      for (const [k, v] of Object.entries(raw).slice(0, 12)) {
        if (!/^[a-z_]{1,24}$/.test(k)) continue;
        if (typeof v === 'number' && Number.isFinite(v)) data[k] = v;
        else if (typeof v === 'string') data[k] = cleanLine(v, 60);
        else if (k === 'pet' && v && typeof v === 'object' && JSON.stringify(v).length < 1500) data[k] = v;
      }
      const today = await query(env,
        `SELECT COUNT(*)::int AS n FROM news_items WHERE user_id = $1 AND created_at > NOW() - INTERVAL '20 hours'`, [session.user_id]);
      if (Number(today.rows[0].n) >= 8) return json(request, { ok: true, full: true });
      const key = `${body.kind}:${session.user_id}:${cleanLine(body.key ?? '', 60)}`;
      await addNews(env, family.id, session.user_id, session.display_name || 'A reporter', body.kind, data, key);
      return json(request, { ok: true });
    });
  }

  /* ── Game saves, sibling pets, gifts ───────────────────────── */
  async function handleSave(request, env, game) {
    return withUser(request, env, async (session) => {
      if (request.method === 'GET') {
        const r = await query(env, `SELECT state, updated_at FROM game_saves WHERE user_id = $1 AND game = $2`, [session.user_id, game]);
        return json(request, { state: r.rows?.[0]?.state || null });
      }
      const { state } = await request.json().catch(() => ({}));
      if (!state || typeof state !== 'object' || Array.isArray(state)) return err(request, 'state must be an object.');
      const text = JSON.stringify(state);
      if (text.length > 200000) return err(request, 'That save is too big.', 413);
      await query(env, `
        INSERT INTO game_saves (user_id, game, state) VALUES ($1,$2,$3::jsonb)
        ON CONFLICT (user_id, game) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()`, [session.user_id, game, text]);
      return json(request, { ok: true });
    });
  }

  async function handleFamilyPets(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      if (!family) return json(request, { friends: [], gifts: [] });
      const [f, g] = await Promise.all([
        query(env, `
          SELECT u.id, u.display_name AS name, s.state->'pets' AS pets FROM family_members fm
            JOIN users u ON u.id = fm.user_id JOIN game_saves s ON s.user_id = u.id AND s.game = 'pets'
           WHERE fm.family_id = $1 AND u.id <> $2 ORDER BY u.display_name`, [family.id, session.user_id]),
        query(env, `
          UPDATE family_cheers c SET seen_at = NOW() FROM users u
           WHERE c.to_user = $1 AND c.kind = 'gift' AND c.seen_at IS NULL AND u.id = c.from_user
          RETURNING c.item, u.display_name AS from_name`, [session.user_id]),
      ]);
      return json(request, { friends: f.rows || [], gifts: g.rows || [] });
    });
  }

  async function handleGift(request, env) {
    return withUser(request, env, async (session) => {
      const family = await getMembership(env, session.user_id);
      const body = await request.json().catch(() => ({}));
      if (!family || !UUID.test(body.to || '') || !GIFTS.includes(body.item)) return err(request, 'Pick a gift.');
      const r = await query(env, `
        INSERT INTO family_cheers (family_id, from_user, to_user, kind, item)
        SELECT $1, $2, fm.user_id, 'gift', $4 FROM family_members fm
         WHERE fm.family_id = $1 AND fm.user_id = $3 AND fm.user_id <> $2
           AND NOT EXISTS (SELECT 1 FROM family_cheers WHERE from_user = $2 AND to_user = $3 AND kind = 'gift' AND created_at > NOW() - INTERVAL '12 hours')
        RETURNING id`, [family.id, session.user_id, body.to, body.item]);
      if (!r.rows?.length) return err(request, 'You already left a gift there today.', 429);
      return json(request, { ok: true });
    });
  }

  /* ── Spelling: one word list for all three games ───────────── */
  async function handleRound(request, env) {
    return withUser(request, env, async (session) => {
      const n = Math.max(4, Math.min(20, Number(new URL(request.url).searchParams.get('n')) || 12));
      const r = await query(env, `
        SELECT w.id, w.word, w.sentence, w.level, s.score, COALESCE(s.misses, 0) AS misses, s.next_review_at,
               s.word_id IS NOT NULL AS tried, p.word_id IS NOT NULL AS personal
          FROM spelling_words w
          LEFT JOIN spelling_word_scores s ON s.word_id = w.id AND s.user_id = $1
          LEFT JOIN spelling_personal p ON p.word_id = w.id AND p.user_id = $1
         WHERE w.level > 0 OR p.word_id IS NOT NULL`, [session.user_id]);
      const rows = r.rows || [];
      const words = pickRound(rows, n, Date.now(), Math.random);
      return json(request, {
        words: words.map(w => ({ id: w.id, word: w.word, sentence: w.sentence, level: w.level, personal: w.personal })),
        level: openLevel(rows),
        mastered: rows.filter(w => Number(w.score) >= 5).length, total: rows.length,
      });
    });
  }

  async function handleResults(request, env) {
    return withUser(request, env, async (session) => {
      const { results } = await request.json().catch(() => ({}));
      const seen = new Map();
      for (const x of (Array.isArray(results) ? results : []).slice(0, 40)) {
        if (UUID.test(x?.word_id || '') && ['right', 'wrong', 'peeked'].includes(x.outcome)) seen.set(x.word_id, x.outcome);
      }
      if (!seen.size) return json(request, { ok: true });
      const cur = await query(env, `SELECT word_id, score, misses FROM spelling_word_scores WHERE user_id = $1 AND word_id = ANY($2::uuid[])`,
        [session.user_id, [...seen.keys()]]);
      const have = new Map((cur.rows || []).map(c => [c.word_id, c]));
      const params = [session.user_id]; const rows = [];
      for (const [id, outcome] of seen) {
        const c = have.get(id) || { score: 0, misses: 0 };
        let score = Number(c.score), misses = Number(c.misses);
        // A word that has never been missed climbs twice as fast, so nobody
        // grinds through a list they already know.
        if (outcome === 'right') score = Math.min(10, score + (misses === 0 && score >= 1 ? 2 : 1));
        if (outcome === 'wrong') { score = Math.max(-10, score - 2); misses++; }
        const i = params.length;
        params.push(id, score, misses, reviewDate(outcome, score, Date.now()));
        rows.push(`($1, $${i + 1}::uuid, $${i + 2}::int, $${i + 3}::int, $${i + 4}::timestamptz)`);
      }
      await query(env, `
        INSERT INTO spelling_word_scores (user_id, word_id, score, misses, next_review_at)
        SELECT v.* FROM (VALUES ${rows.join(',')}) AS v(user_id, word_id, score, misses, next_review_at)
          JOIN spelling_words w ON w.id = v.word_id
        ON CONFLICT (user_id, word_id) DO UPDATE SET
          score = EXCLUDED.score, misses = EXCLUDED.misses, next_review_at = EXCLUDED.next_review_at, updated_at = NOW()`
        .replace('($1,', '($1::uuid,'), params);
      return json(request, { ok: true });
    });
  }

  // Words from an essay go on that kid's own list.
  async function addPersonalWords(env, userId, words) {
    for (const w of words.slice(0, 30)) {
      const word = cleanLine(w.correct, 40);
      if (!/^[A-Za-zÀ-ÿ' -]{2,40}$/.test(word)) continue;
      const sentence = cleanLine(w.sentence, 200);
      await query(env, `
        WITH ins AS (
          INSERT INTO spelling_words (word, sentence, level) VALUES ($2, $3, 0)
          ON CONFLICT (word) DO NOTHING RETURNING id
        )
        INSERT INTO spelling_personal (user_id, word_id)
        SELECT $1::uuid, id FROM ins UNION ALL SELECT $1::uuid, id FROM spelling_words WHERE word = $2::citext
        ON CONFLICT DO NOTHING`, [userId, word, /_{2,}/.test(sentence) ? sentence : '']);
    }
  }

  /* ── Math: what each learner knows ─────────────────────────── */
  async function handleMathStats(request, env) {
    return withUser(request, env, async (session) => {
      const r = await query(env, `SELECT op, a, b, attempts, correct, streak, avg_ms FROM math_fact_stats WHERE user_id = $1`, [session.user_id]);
      return json(request, { facts: r.rows || [] });
    });
  }
  async function handleMathResults(request, env) {
    return withUser(request, env, async (session) => {
      const { results } = await request.json().catch(() => ({}));
      // Several tries at one fact can arrive together; fold them in order.
      const facts = new Map();
      for (const x of (Array.isArray(results) ? results : []).slice(0, 80)) {
        const a = Math.trunc(Number(x?.a)), b = Math.trunc(Number(x?.b));
        if (!['mul', 'div', 'add', 'sub'].includes(x?.op) || !(Math.abs(a) <= 10000) || !(Math.abs(b) <= 1000)) continue;
        const k = `${x.op}:${a}:${b}`;
        const f = facts.get(k) || { op: x.op, a, b, attempts: 0, correct: 0, tail: 0, missed: false, ms: [] };
        f.attempts++;
        if (x.ok) { f.correct++; f.tail++; f.ms.push(Math.max(200, Math.min(60000, Number(x.ms) || 60000))); }
        else { f.tail = 0; f.missed = true; }
        facts.set(k, f);
      }
      for (const f of facts.values()) {
        const ms = f.ms.length ? Math.round(f.ms.reduce((p, c) => p + c, 0) / f.ms.length) : null;
        await query(env, `
          INSERT INTO math_fact_stats (user_id, op, a, b, attempts, correct, streak, avg_ms) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
          ON CONFLICT (user_id, op, a, b) DO UPDATE SET
            attempts = math_fact_stats.attempts + EXCLUDED.attempts,
            correct  = math_fact_stats.correct + EXCLUDED.correct,
            streak   = CASE WHEN $9::boolean THEN EXCLUDED.streak ELSE math_fact_stats.streak + EXCLUDED.streak END,
            avg_ms   = CASE WHEN EXCLUDED.avg_ms IS NULL THEN math_fact_stats.avg_ms
                            WHEN math_fact_stats.avg_ms IS NULL THEN EXCLUDED.avg_ms
                            ELSE (math_fact_stats.avg_ms * 0.6 + EXCLUDED.avg_ms * 0.4)::int END,
            updated_at = NOW()`,
          [session.user_id, f.op, f.a, f.b, f.attempts, f.correct, f.tail, ms, f.missed]);
      }
      return json(request, { ok: true });
    });
  }

  /* ── Routes ────────────────────────────────────────────────── */
  async function route(request, env, path, method) {
    if (path === '/activity/beat' && method === 'POST') return handleBeat(request, env);
    if (path === '/goals' && method === 'GET') return handleGoals(request, env);
    if (path === '/goals/cheer' && method === 'POST') return handleCheer(request, env);
    if (path === '/goals/settings' && (method === 'GET' || method === 'PUT')) return handleGoalSettings(request, env);
    if (path === '/goals/off' && method === 'POST') return handleDayOff(request, env);
    let m;
    if ((m = path.match(/^\/goals\/off\/(\d{1,18})$/)) && method === 'DELETE') return handleDayOff(request, env, m[1]);
    if ((m = path.match(/^\/goals\/tickets\/(\d{1,18})$/)) && method === 'PATCH') return handleTicket(request, env, m[1]);
    if ((m = path.match(/^\/goals\/rewards\/(\d{1,6})\/enjoyed$/)) && method === 'POST') return handleRewardEnjoyed(request, env, m[1]);
    if ((m = path.match(/^\/polls\/([0-9a-f-]{36})\/(vote|suggest)$/i)) && method === 'POST')
      return m[2] === 'vote' ? handleVote(request, env, m[1]) : handleSuggest(request, env, m[1]);
    if (path === '/paper' && method === 'GET') return handlePaper(request, env);
    if (path === '/paper/headlines' && method === 'GET') return handleHeadlines(request, env);
    if (path === '/paper/news' && method === 'POST') return handleGameNews(request, env);
    if ((m = path.match(/^\/paper\/news\/(\d{1,18})$/)) && method === 'DELETE') return handleHideNews(request, env, m[1]);
    if ((m = path.match(/^\/games\/(restaurant|pets)\/save$/)) && (method === 'GET' || method === 'PUT')) return handleSave(request, env, m[1]);
    if (path === '/games/pets/family' && method === 'GET') return handleFamilyPets(request, env);
    if (path === '/games/pets/gift' && method === 'POST') return handleGift(request, env);
    if (path === '/spelling/round' && method === 'GET') return handleRound(request, env);
    if (path === '/spelling/results' && method === 'POST') return handleResults(request, env);
    if (path === '/math/stats' && method === 'GET') return handleMathStats(request, env);
    if (path === '/math/results' && method === 'POST') return handleMathResults(request, env);
    return null;
  }

  return { route, addNews, addPersonalWords, familySettings };
}

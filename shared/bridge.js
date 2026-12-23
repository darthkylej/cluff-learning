/* The Bridge's goal board. Uses index.html's own api(), esc(), toast(),
   openModal() and closeModal(). Everyone in the family sees the same board. */
(function () {
  const FACE = { Claire: '#f5a3c7', Edmund: '#7cc7ff', Estelle: '#c3a6ff', Evan: '#8be3a5' };
  const FALL = ['#7cc7ff', '#f5a3c7', '#8be3a5', '#c3a6ff', '#ffd08a'];
  const CHEERS = ['👏', '🎉', '💪'];
  const DAYS = ['M', 'T', 'W', 'T', 'F'];
  const SHORT = { 'spanish-tutor': 'Spanish', 'essay-coach': 'Writing', 'math-facts': 'Math', 'spelling-drill': 'Spelling', 'typing-trainer': 'Typing' };
  const ICON = { 'spanish-tutor': '💬', 'essay-coach': '✏️', 'math-facts': '🔢', 'spelling-drill': '🔤', 'typing-trainer': '⚔️' };
  const mins = s => Math.floor(s / 60);
  const need = s => Math.max(1, Math.ceil(s / 60));
  const el = id => document.getElementById(id);
  let B = null, timer = null;

  function ring(frac, icon, full) {
    const c = 2 * Math.PI * 42;
    return `<svg class="ring" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="42" fill="none" stroke="${full ? 'rgba(90,60,0,.2)' : 'rgba(255,255,255,.1)'}" stroke-width="12"/>
      <circle cx="52" cy="52" r="42" fill="none" stroke="${full ? '#7a5200' : '#ffd34d'}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(Math.min(1, frac) * c).toFixed(1)} ${c}" transform="rotate(-90 52 52)" ${frac <= 0 ? 'opacity="0"' : ''}/>
      <text x="52" y="64" text-anchor="middle" font-size="34">${full ? '⭐' : icon}</text></svg>`;
  }

  function mineHtml(k) {
    const left = k.subjects.filter(s => !s.full).length, weekend = !k.is_school_day;
    const title = k.day_complete ? 'All goals done today!' : k.off ? 'Day off. Enjoy it!' : weekend
      ? (k.owed_seconds ? 'Makeup time' : 'No goals today') : `${left} ${left === 1 ? 'goal' : 'goals'} to go today`;
    const say = k.day_complete ? 'You did every one. Amazing work!' : weekend
      ? (k.owed_seconds ? `${need(k.owed_seconds)} minutes will finish your week.` : 'Extra practice is still welcome.')
      : k.owed_seconds ? `Extra minutes also fix your short days (${need(k.owed_seconds)} min to make up).` : 'Tap one to start.';
    return `<div class="gb-mine ${k.day_complete ? 'done' : ''}"><div class="gb-top"><h2>${title}</h2><span class="say">${say}</span></div>
      <div class="gb-tiles">${k.subjects.map(s => {
        const full = s.full && !(s.owed > 0) || (weekend && !s.owed);
        const m = weekend ? (s.owed ? `${need(s.owed)} min to make up` : 'All set') : s.full ? 'Done!' : `${mins(s.filled)} of ${mins(s.target)} min`;
        return `<button class="gb-tile ${s.full || (weekend && !s.owed) ? 'full' : ''}" data-go="${esc(s.slug)}">${ring(weekend ? (s.owed ? 1 - s.owed / Math.max(s.owed, s.target) : 1) : s.filled / s.target, ICON[s.slug] || '⭐', s.full || (weekend && !s.owed))}
          <div class="n">${esc(SHORT[s.slug] || s.name)}</div><div class="m">${m}</div>${!weekend && s.owed ? `<span class="owe">+${need(s.owed)} min to make up</span>` : ''}</button>`;
      }).join('')}</div></div>`;
  }

  function kidHtml(k, i) {
    const me = k.id === B.me, weekend = !k.is_school_day;
    const left = k.subjects.filter(s => !s.full).length;
    const st = k.day_complete ? 'All done today!' : k.off ? 'Day off' : weekend ? (k.owed_seconds ? `${need(k.owed_seconds)} min to finish the week` : 'Week looking good')
      : left === k.subjects.length && k.subjects.every(s => s.filled < 5) ? 'Not started yet' : `${left} to go`;
    return `<article class="gb-kid ${me ? 'me' : ''} ${k.day_complete ? 'done' : ''}">
      <header><div class="gb-face" style="background:${FACE[k.name] || FALL[i % FALL.length]}">${esc(k.name[0])}</div>
        <div><div class="nm">${esc(k.name)}${me ? ' (you)' : ''}</div><div class="st">${st}</div></div>
        <div class="gb-streak" title="School days in a row">🔥 ${k.streak}<small>day streak</small></div></header>
      ${k.subjects.map(s => { const full = weekend ? !s.owed : s.full, pc = weekend ? (s.owed ? 100 - Math.min(100, s.owed / s.target * 100) : 100) : s.filled / s.target * 100;
        return `<div class="gb-bar ${full ? 'full' : ''}"><span class="t">${esc(SHORT[s.slug] || s.name)}</span><span class="track"><span class="fill" style="display:block;width:${Math.min(100, pc).toFixed(0)}%"></span></span><span class="v">${full ? '✓' : weekend ? `${need(s.owed)} left` : `${mins(s.filled)}/${mins(s.target)}`}</span></div>`; }).join('')}
      <div class="gb-week">${k.week.map((d, j) => `<span class="gb-day ${d.status}" title="${({ done: 'Finished', short: 'Can still be made up by Saturday', today: 'Today', off: 'Day off', missed: 'Short', future: 'Coming up', before: '' })[d.status]}">${d.status === 'done' ? '★' : DAYS[j]}</span>`).join('')}</div>
      <div class="gb-foot">${k.tickets.length ? `<span class="gb-ticket">🎟️ ${k.tickets.length > 1 ? k.tickets.length + ' × ' : ''}30 min screen time</span>` : ''}
        ${me ? '' : `<span class="gb-cheers">${CHEERS.map(c => `<button data-cheer="${c}" data-to="${esc(k.id)}" aria-label="Cheer for ${esc(k.name)}">${c}</button>`).join('')}</span>`}</div>
    </article>`;
  }

  function trailHtml() {
    const t = B.trail, steps = [];
    for (let i = 1; i <= t.goal; i++) steps.push(`<span class="gb-step ${i <= t.at ? 'on' : ''} ${i === t.at + 1 ? 'here' : ''}">${i <= t.at ? '★' : i}</span>`);
    const p = B.poll; let vote = '';
    if (p) {
      const tally = k => p.votes.filter(v => v.choice === k).map(v => v.name).join(', ');
      const win = p.options.find(o => o.key === p.winner);
      vote = `<div class="gb-poll"><h3>${p.status === 'closed' ? `${win.icon || '🎉'} You picked: ${esc(win.label)}!` : p.status === 'tie' ? 'It is a tie! Change your vote, or a parent decides.' : 'You did it! Vote for your movie reward'}</h3>
        ${p.status === 'closed' ? '' : `<div class="gb-opts">${p.options.map(o => `<button class="gb-opt ${p.my_vote === o.key ? 'mine' : ''}" data-vote="${esc(o.key)}"><span class="ic">${o.icon || '🗳️'}</span>${esc(o.label)}<small>${esc(tally(o.key))}</small></button>`).join('')}</div>`}
        ${B.is_parent && p.status === 'closed' ? `<button class="btn" data-enjoyed="${t.waiting}">We did it. Start the next trail</button>` : ''}</div>`;
    }
    const togo = t.goal - t.at;
    return `<div class="gb-trail"><div class="row"><span class="big">${t.at} of ${t.goal} days</span><span class="say" style="color:var(--dim)">${t.at === 0 ? 'Everyone finishes their goals = one step.' : `${togo} more ${togo === 1 ? 'day' : 'days'} until movie time!`}${t.done_today ? ' Today is done!' : ''}</span></div>
      <div class="gb-path" style="margin-top:2.1rem">${steps.join('')}<span class="gb-prize">🍿</span></div>${vote}</div>`;
  }

  function paperHtml(p) {
    if (!p || p.error) return '';
    const s = p.story, news = (p.news || []).filter(n => !s || n.kind !== 'essay_published').slice(0, s ? 3 : 4);
    const name = p.name || 'Our Family Newspaper';
    return `<a class="gb-paper ${s?.picture ? '' : 'nopic'}" href="news.html"><div class="mast">${esc(name)}</div>
      ${s?.picture ? `<img src="${esc(s.picture)}" alt="${esc(s.picture_caption || '')}">` : ''}<div>
      ${s ? `<h3>${esc(s.title)}</h3><p><b>By ${esc(s.author)}</b>. ${esc((s.excerpt || '').replace(/\s+\S*$/, ''))}…</p>` : `<h3>Wanted: reporters!</h3><p>Finish an essay and it lands right here on the front page.</p>`}
      ${news.length ? `<ul>${news.map(n => `<li>${esc(n.headline)}</li>`).join('')}</ul>` : ''}
      <span class="more">${p.poll_open ? 'Read the paper and vote on its name →' : 'Read the whole paper →'}</span></div></a>`;
  }

  function parties(before) {
    const G = window.CLSGoals; if (!G || !B) return;
    for (const c of B.cheers || []) G.celebrate({ title: `${c.from_name} sent you a cheer!`, icon: c.item });
    const me = B.learners.find(l => l.id === B.me);
    if (me?.day_complete && me.subjects.some(s => s.worked > 0) && G.once(`${B.today}:day`)) G.celebrate({ big: true, icon: '🏆', title: 'All goals done!', sub: me.streak > 1 ? `That is ${me.streak} school days in a row!` : 'You finished every goal for today.' });
    if (me) for (const t of me.tickets) if (G.once('ticket:' + t.id)) G.celebrate({ big: true, icon: '🎟️', title: 'Perfect week!', sub: 'You earned an extra 30 minutes of screen time.' });
    if (B.trail.family_days > 0 && G.once('trail:' + B.trail.family_days)) {
      if (B.trail.waiting && B.trail.at === 0) G.celebrate({ big: true, icon: '🎬', title: 'Movie time!', sub: 'The whole trail is done. Time to vote!' });
      else if (!before || before.trail.family_days < B.trail.family_days) { G.once(`${B.today}:family`); G.celebrate({ big: true, icon: '🍿', title: 'The whole crew did it!', sub: `Day ${B.trail.at} of ${B.trail.goal} on the trail to the movie!` }); }
    }
    if (before) for (const l of B.learners) {
      const old = before.learners.find(x => x.id === l.id);
      if (l.id !== B.me && l.day_complete && old && !old.day_complete) G.celebrate({ title: `${l.name} finished every goal!`, icon: '🎉' });
    }
  }

  function render() {
    const box = el('goalBoard'); if (!box) return;
    if (!B || B.error || !B.learners?.some(l => l.subjects.length)) { box.hidden = true; return; }
    box.hidden = false;
    const me = B.learners.find(l => l.id === B.me && l.subjects.length);
    el('gbMine').innerHTML = me ? mineHtml(me) : '';
    el('gbMineWrap').hidden = !me;
    el('gbCrew').innerHTML = B.learners.filter(l => l.subjects.length).map(kidHtml).join('');
    el('gbTrail').innerHTML = trailHtml();
    el('gbControls').hidden = !B.is_parent;
  }

  async function load() {
    const r = await api('GET', '/goals');
    if (r.error) { if (!B) { el('goalBoard').hidden = true; toast('The goal board could not load. ' + r.error, true); } return; }
    const before = B; B = r; render(); parties(before);
  }
  window.loadGoalBoard = async function () {
    await Promise.all([load(), api('GET', '/paper/headlines').then(p => { el('gbPaper').innerHTML = paperHtml(p); })]);
    clearInterval(timer);
    timer = setInterval(() => { if (document.visibilityState === 'visible') load(); }, 60000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') load(); });
  };

  el('goalBoard').addEventListener('click', async e => {
    const go = e.target.closest('[data-go]'), ch = e.target.closest('[data-cheer]'), v = e.target.closest('[data-vote]'), en = e.target.closest('[data-enjoyed]');
    if (go) { const s = B.learners.flatMap(l => l.subjects).find(x => x.slug === go.dataset.go); if (s?.url) location.href = s.url; }
    if (ch) { ch.disabled = true; const r = await api('POST', '/goals/cheer', { to: ch.dataset.to, item: ch.dataset.cheer }); toast(r.error || 'Cheer sent!', !!r.error); setTimeout(() => { ch.disabled = false; }, 1500); }
    if (v) { const r = await api('POST', `/polls/${B.poll.id}/vote`, { choice: v.dataset.vote }); if (r.error) toast(r.error, true); else { B.poll = r.poll; render(); if (r.poll.status === 'closed') window.CLSGoals.celebrate({ big: true, icon: '🗳️', title: 'The votes are in!', sub: r.poll.options.find(o => o.key === r.poll.winner).label }); } }
    if (en) { await api('POST', `/goals/rewards/${en.dataset.enjoyed}/enjoyed`); load(); }
  });

  /* ── Parent controls ─────────────────────────────────────── */
  let S = null, tab = 'off';
  const nice = d => new Date(d + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
  function drawControls() {
    document.querySelectorAll('#goalModal [data-tab]').forEach(b => b.classList.toggle('ghost', b.dataset.tab !== tab));
    const box = el('gcBody');
    if (tab === 'off') box.innerHTML = `<div class="gc-two"><label class="field"><span class="label">First day</span><input id="offFrom" class="input" type="date" value="${B.today}"></label>
        <label class="field"><span class="label">Last day</span><input id="offTo" class="input" type="date" value="${B.today}"></label></div>
        <div class="gc-two"><label class="field"><span class="label">Who</span><select id="offWho" class="input"><option value="">Everyone</option>${B.learners.map(l => `<option value="${esc(l.id)}">${esc(l.name)}</option>`).join('')}</select></label>
        <label class="field"><span class="label">Reason</span><input id="offWhy" class="input" maxlength="60" placeholder="Holiday, sick day"></label></div>
        <button class="btn" id="offAdd">Add days off</button>
        <div style="margin-top:1rem">${(B.days_off || []).map(d => `<div class="gc-row"><span><b>${esc(nice(d.d))}</b> · ${esc(d.name)}${d.reason ? ' · ' + esc(d.reason) : ''}</span><button class="btn ghost sm" data-undo="${esc(d.id)}">Remove</button></div>`).join('') || '<p style="color:var(--dim)">No days off coming up.</p>'}</div>`;
    if (tab === 'targets') box.innerHTML = `<div style="overflow-x:auto"><table class="gc-table"><tr><th></th>${S.tools.map(t => `<th>${esc(SHORT[t.slug] || t.name)}</th>`).join('')}</tr>
        ${S.learners.map(l => `<tr data-kid="${esc(l.id)}"><td><b>${esc(l.name)}</b></td>${S.tools.map(t => `<td><input class="input" type="number" min="0" max="240" data-slug="${esc(t.slug)}" value="${l.targets[t.slug] || 0}"></td>`).join('')}</tr>`).join('')}</table></div>
        <p style="color:var(--dim);font-size:.85rem">Minutes each school day. 0 means no goal.</p>
        <div class="gc-two"><label class="field"><span class="label">Days to a movie</span><input id="gcDays" class="input" type="number" min="1" max="200" value="${S.reward_days}"></label>
        <label class="field"><span class="label">Goals start on</span><input id="gcStart" class="input" type="date" value="${S.start_date}"></label></div>
        <button class="btn" id="gcSave">Save</button>`;
    if (tab === 'tickets') { const all = B.learners.flatMap(l => l.tickets.map(t => ({ ...t, name: l.name })));
      box.innerHTML = all.map(t => `<div class="gc-row"><span>🎟️ <b>${esc(t.name)}</b> · ${t.minutes} min · week of ${esc(nice(t.week_start))}</span><button class="btn sm" data-use="${esc(t.id)}">Used</button></div>`).join('') || '<p style="color:var(--dim)">No tickets waiting. A perfect week earns one.</p>'; }
  }
  el('gbControls').addEventListener('click', async () => { S = await api('GET', '/goals/settings'); if (S.error) { toast(S.error, true); return; } tab = 'off'; drawControls(); openModal('goalModal'); });
  el('goalModal').addEventListener('click', async e => {
    const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; drawControls(); return; }
    if (e.target.id === 'goalModal' || e.target.closest('[data-close]')) { closeModal('goalModal'); return; }
    const act = async (p, ok) => { const r = await p; toast(r.error || ok, !!r.error); if (!r.error) { await load(); drawControls(); } };
    if (e.target.id === 'offAdd') return act(api('POST', '/goals/off', { from: el('offFrom').value, to: el('offTo').value, user_id: el('offWho').value || null, reason: el('offWhy').value }), 'Days off added.');
    if (e.target.dataset.undo) return act(api('DELETE', '/goals/off/' + e.target.dataset.undo), 'Removed.');
    if (e.target.dataset.use) return act(api('PATCH', '/goals/tickets/' + e.target.dataset.use, { used: true }), 'Ticket marked used.');
    if (e.target.id === 'gcSave') {
      const learners = [...document.querySelectorAll('#gcBody [data-kid]')].map(r => ({ id: r.dataset.kid, targets: Object.fromEntries([...r.querySelectorAll('input')].map(i => [i.dataset.slug, Number(i.value)])) }));
      await act(api('PUT', '/goals/settings', { reward_days: Number(el('gcDays').value), start_date: el('gcStart').value, learners }), 'Goals saved.');
      S = await api('GET', '/goals/settings'); drawControls();
    }
  });
})();

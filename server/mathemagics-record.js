/* ============================================================
   The record of The Forbidden Art of Mathemagics.

   entity     anyone or anything that exists: a person, group, place or thing
   fact       one thing that is true or happened. Its words never change
   link       what a fact means to an entity, and how much it matters now
   in motion  something under way that will end

   Whoever and whatever is in the scene brings its own facts along.
   Pure functions: no database and no AI. The code keeps the numbers,
   the AI only says in words what happened.
============================================================ */
import { line, alike, firstName, isWoman } from './mathemagics-core.js';

const list = v => Array.isArray(v) ? v : [], clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const int = (v, lo, hi, d) => { const n = Math.round(Number(v)); return v !== null && v !== '' && Number.isFinite(n) ? clamp(n, lo, hi) : d; };
export const FEEL = ['trust', 'affection', 'respect', 'fear', 'debt'], HERO = 'hero';
export const FADE = 1 / 3;            // a passing thing loses one point every three turns
export const SHOWN = 5;               // facts each person brings along
let made = 0; const newId = c => `${c}${Date.now().toString(36)}${(made = (made + 1) % 46656).toString(36)}`;

/* ── How much a fact matters now ────────────────────────────── */
export const importance = (l, turn) => { if (l.is_core) return l.start_importance; const n = l.start_importance - l.decay_per_turn * Math.max(0, turn - l.since_turn); return n > 0.05 ? n : 0; };      // a crumb is nothing
// Feelings are added up from what somebody remembers. A long history outweighs one bad moment,
// because only the total is cut off at 10, never what lies behind it.
export function feelOf(base, links, turn) {
  const sum = Object.fromEntries(FEEL.map(k => [k, Number(base?.[k]) || 0]));
  for (const l of links) { if (l.toward_id !== HERO) continue; const share = l.start_importance > 0 ? importance(l, turn) / l.start_importance : 0; for (const k of FEEL) sum[k] += (l[k] || 0) * share; }
  return Object.fromEntries(FEEL.map(k => [k, clamp(Math.round(sum[k]), -10, 10)]));
}

/* ── The record in memory for one turn ──────────────────────── */
export function makeRecord({ facts = [], links = [], motions = [] } = {}, turn = 0, page = 0) {
  const F = new Map(), K = new Map(), M = new Map(), was = new Map(), key = l => `${l.entity_id}|${l.fact_id}`;
  const take = (map, id, r) => { if (map.has(id)) return; const own = { ...r }; map.set(id, own); was.set(own, JSON.stringify(own)); };
  const rec = {
    turn, page, facts: F, links: K, motions: M,
    add(more) { for (const f of list(more.facts)) take(F, f.id, f); for (const l of list(more.links)) take(K, key(l), l); for (const m of list(more.motions)) take(M, m.id, m); },
    // What an entity carries with it, heaviest first. What is no longer so stays only with whoever it meant something to.
    of(id, { hidden = false } = {}) {
      return [...K.values()].filter(l => l.entity_id === id).map(l => ({ link: l, fact: F.get(l.fact_id), now: importance(l, rec.turn) }))
        .filter(x => x.fact && x.now > 0 && (hidden || !x.fact.is_secret) && (rec.still(x.fact) || x.link.meaning)).sort((a, b) => b.now - a.now || b.fact.happened_turn - a.fact.happened_turn);
    },
    linksOf: id => [...K.values()].filter(l => l.entity_id === id),
    still: f => !f.replaced_by_id && !f.ended_turn,
    condition(id) { return rec.of(id).filter(x => x.fact.fact_type === 'condition' && rec.still(x.fact) && x.link.meaning === '').map(x => x.fact).sort((a, b) => b.happened_turn - a.happened_turn)[0]; },
    // One new fact, tied to at least one entity. Something already known is not written twice.
    addFact({ statement, type = 'event', status = 'live', checkIn = 0, replaces = null, secret = false, links = [] }) {
      const said = line(statement, 200); if (!said || !links.length) return null;
      const old = replaces && F.get(replaces), near = new Set(links.map(l => l.entity));
      const same = !old && [...F.values()].find(f => rec.still(f) && f.is_secret === !!secret && alike(f.statement, said) && [...K.values()].some(l => l.fact_id === f.id && near.has(l.entity_id)));
      const f = same || { id: newId('f'), statement: said, fact_type: type === 'condition' ? 'condition' : 'event', status: ['live', 'settled', 'history'].includes(status) ? status : 'live', happened_turn: rec.turn, check_again_turn: Number(checkIn) > 0 ? rec.turn + int(checkIn, 1, 500, 1) : null, ended_turn: null, replaced_by_id: null, is_secret: !!secret, from_page: rec.page };
      F.set(f.id, f); if (old && old !== f) { old.replaced_by_id = f.id; old.ended_turn = rec.turn; old.status = 'history'; old.check_again_turn = null; }
      for (const l of links) rec.link(l.entity, f.id, l); return f;
    },
    link(entity, fact, { meaning = '', core = false, importance: start = 4, fade, toward = HERO, ...o } = {}) {
      const k = `${entity}|${fact}`, was = K.get(k), n = clamp(Number(start) || 4, 1, 10);
      const l = { entity_id: entity, fact_id: fact, meaning: line(meaning, 140), is_core: !!core, start_importance: n, decay_per_turn: core ? 0 : fade ?? Number(FADE.toFixed(4)), since_turn: rec.turn, toward_id: entity === HERO ? null : toward, from_page: rec.page, ...Object.fromEntries(FEEL.map(f => [f, int(o[f], -10, 10, 0)])) };
      // Hearing of it again may deepen a memory, never wear it away.
      if (was) { if (!was.is_core && (l.is_core || importance(was, rec.turn) < n)) Object.assign(was, l, { from_page: was.from_page, meaning: l.meaning || was.meaning }); return was; }
      K.set(k, l); return l;
    },
    end(id) { const f = F.get(id); if (f) { f.ended_turn = rec.turn; f.status = 'history'; f.check_again_turn = null; } },
    settle(id, to) { const f = F.get(id); if (f && ['live', 'settled', 'history'].includes(to)) f.status = to; },
    // Something set going. It must say what ends it.
    start({ what, where = null, stage = '', ends_when, in: inTurns, by = 'story' }) {
      const w = line(what, 140), e = line(ends_when, 120); if (!w || !e || rec.running().length >= 6 || rec.running().some(m => alike(m.what, w))) return null;
      const m = { id: newId('m'), what: w, location_id: where || null, stage: line(stage, 120), due_turn: rec.turn + int(inTurns, 1, 40, 3), ends_when: e, set_by: by, status: 'running', from_page: rec.page }; M.set(m.id, m); return m;
    },
    running: () => [...M.values()].filter(m => m.status === 'running'),
    finish(id, how, about = []) { const m = M.get(id); if (!m || m.status !== 'running') return null; m.status = how === 'stopped' ? 'stopped' : 'happened'; return m; },
    // Whatever is long overdue has quietly stopped. The list never fills with old news.
    tidy() { for (const m of rec.running()) if (rec.turn - m.due_turn > 4) m.status = 'stopped'; },
    due: ids => [...F.values()].filter(f => f.check_again_turn !== null && f.check_again_turn <= rec.turn && rec.still(f) && [...K.values()].some(l => l.fact_id === f.id && ids.has(l.entity_id))),
    // One entity turns out to be another: everything it carried goes along.
    join(from, to) { for (const l of rec.linksOf(from)) if (!K.has(`${to}|${l.fact_id}`)) K.set(`${to}|${l.fact_id}`, { ...l, entity_id: to, from_page: rec.page }); },
    copy(from, to) { rec.join(from, to); },
    changes() { const ch = m => [...m.values()].filter(r => was.get(r) !== JSON.stringify(r)); return { facts: ch(F), links: ch(K), motions: ch(M) }; },
    saved(c) { for (const r of [...c.facts, ...c.links, ...c.motions]) was.set(r, JSON.stringify(r)); },
  };
  rec.add({ facts, links, motions }); return rec;
}

/* ── What the record keeper reports, checked and written down ── */
// known(id or name) gives the id of an entity that exists, or nothing. ids: how facts and motions were numbered for the AI.
export function report(rec, got, { known, place, ids = { facts: [], motions: [] } }) {
  const c = got && typeof got === 'object' ? got : {}, num = (v, l, arr) => arr[parseInt(String(v ?? '').replace(new RegExp(`^${l}`, 'i'), ''), 10) - 1] || null, wrote = [];
  for (const f of list(c.facts).slice(0, 3)) {
    const about = [...new Set(list(f?.about).map(known).filter(Boolean))], feels = list(f?.feel).map(x => ({ ...x, entity: known(x?.who) })).filter(x => x.entity && x.entity !== HERO).slice(0, 16);
    const lasting = f?.type === 'condition' && !(Number(f.check_in) > 0), links = new Map(about.map(e => [e, { entity: e, core: lasting, importance: lasting ? 6 : 5 }]));
    for (const x of feels) links.set(x.entity, { entity: x.entity, meaning: x.meaning, core: x.core === true, importance: int(x.importance, 1, 10, 4), ...Object.fromEntries(FEEL.map(k => [k, int(x[k], -10, 10, 0)])) });
    if (!links.size) links.set(place, { entity: place, importance: 4 });
    const old = num(f.replaces, 'F', ids.facts), n = rec.addFact({ statement: f.statement, type: f.type, status: f.status === 'settled' ? 'settled' : 'live', checkIn: f.check_in, replaces: old, links: [...links.values()] }); if (n) wrote.push(n);
  }
  for (const v of list(c.ended_facts).slice(0, 6)) { const id = num(v, 'F', ids.facts); if (id) rec.end(id); }
  for (const v of list(c.settled_facts).slice(0, 6)) { const id = num(v, 'F', ids.facts); if (id) rec.settle(id, 'settled'); }
  for (const v of list(c.motion_ended).slice(0, 4)) { const id = num(v?.id, 'M', ids.motions); if (id) rec.finish(id, v.how); }
  for (const m of list(c.motion).slice(0, 1)) rec.start({ ...m, where: place, by: 'story' });
  return wrote;
}

/* ── In words, for the AI ───────────────────────────────────── */
export const tellFact = (rec, x) => { const f = x.fact, past = !rec.still(f) ? ' (no longer so)' : ''; return x.link.meaning ? `${x.link.meaning}${/[.!?]["”]?$/.test(x.link.meaning) ? '' : '.'} [${f.statement}${past}]` : f.statement + past; };
export function motionsNear(rec, place, nameOf = x => x) {
  return rec.running().filter(m => !m.location_id || m.location_id === place || m.due_turn - rec.turn <= 1).sort((a, b) => a.due_turn - b.due_turn).map(m => { const n = m.due_turn - rec.turn; return { m, text: `${m.what}${m.stage ? `, ${m.stage}` : ''}${m.location_id && m.location_id !== place ? ` (at ${nameOf(m.location_id)})` : ''}. ${n <= 0 ? 'DUE NOW: it comes to a head on this page.' : `Comes to a head in about ${n} ${n === 1 ? 'page' : 'pages'}: nearer, not here yet.`} It is over when ${m.ends_when.replace(/\.$/, '')}.` }; });
}

/* ── Somebody new. The AI names them, the code makes the record ─ */
const KINDS = new Set(['person', 'group', 'thing']);
export function ask(v) { return v && KINDS.has(v.kind) && line(v.what || v.name, 160) ? { kind: v.kind, name: line(v.name, 40), what: line(v.what, 160), looks: v.looks, count: int(v.count, 2, 5000, 0) } : null; }
// Is there already somebody by that name, or somebody told in nearly the same words?
export function twin(want, people) {
  const n = firstName(want.name || ''), proper = /^\p{Lu}/u.test(want.name || '') && n.length > 2;
  return people.find(p => proper && [p.name, ...list(p.aka)].some(x => firstName(x) === n)) || people.find(p => want.what && p.core && want.what.length > 40 && alike(want.what, p.core)) || null;
}

/* ── Could the woman at the door be somebody we know? ─────────── */
const TENS = { twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }, UNITS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'], TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
export function ageOf(text) {
  const t = String(text || '').toLowerCase(), m = /\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[- ](one|two|three|four|five|six|seven|eight|nine)\b)?/.exec(t.slice(0, 160)); if (m) return TENS[m[1]] + Math.max(0, UNITS.indexOf(m[2] || ''));
  const teen = TEENS.findIndex(w => new RegExp(`\\b${w}\\b`).test(t.slice(0, 160))); if (teen >= 0) return 10 + teen; const n = /\b([1-9]\d)\b(?! ?(?:kg|men|people|meters|pounds|pennies|coins))/.exec(t.slice(0, 160)); if (n) return Number(n[1]);
  return /\b(child|little girl|little boy)\b/.test(t) ? 9 : /\b(girl|boy|teen)\b/.test(t) ? 14 : /\byoung\b/.test(t) ? 22 : /\b(old|elderly|gray-haired|white-haired|aged)\b/.test(t) ? 70 : 0;
}
// prov, other: entities. pages: [{ entity_ids }] of this book. steps: how many ways lie between their places, or null.
export function mayMerge(prov, other, { pages, steps, links = [] }) {
  const no = why => ({ ok: false, why }), said = t => String(t || '').toLowerCase();
  if (!prov || !other || prov.id === other.id || other.id === HERO) return no('not two people');
  if ((prov.kind || 'person') !== (other.kind || 'person')) return no('not the same kind');
  if (['dead', 'out'].includes(other.health) || other.status !== 'active') return no('the other one is not able to be there');
  if (pages.some(p => p.entity_ids.includes(prov.id) && p.entity_ids.includes(other.id))) return no('both were in one scene');
  if (pages.some(p => p.entity_ids.includes(other.id))) return no('the hero has met them and would have known them');
  if (/^\p{Lu}/u.test(prov.name) && firstName(prov.name) !== firstName(other.name)) return no('the page gave another name');
  if (isWoman({ name: prov.name, core: prov.description }) !== isWoman({ name: other.name, core: other.description })) return no('one is a woman, the other is not');
  const a = ageOf(`${prov.name} ${prov.description}`), b = ageOf(`${other.name} ${other.description}`); if (a && b && Math.abs(a - b) > 10) return no('their ages do not fit');
  if (steps === null || steps > 3) return no('they could not have got there');
  if (links.some(l => l.entity_id !== HERO && /\bstranger\b/i.test(l.meaning || ''))) return no('someone took them for a stranger');
  return { ok: true, why: '' };
}
export function stepsBetween(paths, a, b) { if (!a || !b) return null; let edge = [a], seen = new Set(edge); for (let n = 0; n < 6; n++) { if (edge.includes(b)) return n; edge = paths.flatMap(p => edge.includes(p.a) ? [p.b] : edge.includes(p.b) ? [p.a] : []).filter(x => !seen.has(x)); edge.forEach(x => seen.add(x)); } return null; }

/* ── The director's outline: short lines, changed one at a time ─ */
export const PARTS = ['book', 'timeline', 'far', 'clues'], LINES = 40;
export function edit(outline, ops) {
  const out = list(outline).map(l => ({ ...l })); let next = out.reduce((n, l) => Math.max(n, l.n), 0) + 1, refused = 0;
  for (const o of list(ops).slice(0, 45)) {
    const at = out.findIndex(l => l.n === Number(o?.n)), text = line(o?.text, 200);
    if (o?.op === 'drop') { if (at >= 0) out.splice(at, 1); else refused++; }
    else if (o?.op === 'change') { if (at >= 0 && text) out[at].text = text; else refused++; }
    else if (o?.op === 'add' && text && PARTS.includes(o.part) && out.length < LINES) out.push({ n: next++, part: o.part, text });
    else refused++;
  }
  return { outline: out, refused };
}
export const showOutline = o => PARTS.map(p => { const l = list(o).filter(x => x.part === p); return l.length ? `${{ book: 'THE SHAPE OF THE BOOK AND ITS ENDING', timeline: 'TIMELINE, done and to come', far: 'WHAT FAR-OFF PEOPLE ARE DOING', clues: 'CLUES to plant and pay off' }[p]}\n${l.map(x => `${x.n}. ${x.text}`).join('\n')}` : ''; }).filter(Boolean).join('\n');

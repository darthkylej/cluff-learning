/* ============================================================
   The map of The Forbidden Art of Mathemagics, kept in tables.

   mathemage_entities  one row for each person, group, place and thing
   mathemage_paths     one row for each way between two places

   This file turns rows into the scene the hero stands in, and the
   scene back into rows. Pure functions, no database and no AI.
============================================================ */
import { find, slug, line, exactly, newPerson, isGemName } from './mathemagics-core.js';
import { feelOf, tellFact, SHOWN } from './mathemagics-record.js';

export const HERO = 'hero', AWAY = 'away';
let made = 0; const newId = () => `n${Date.now().toString(36)}${(made = (made + 1) % 1296).toString(36)}`;
const clean = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined));
export const pathId = (x, y) => [x, y].sort().join('~');

/* ── One thing: row to object and back ──────────────────────── */
function live(r) {
  const b = r.body || {};
  if (r.kind === 'person') { const base = b.base || b.feel || {}; return { core: '', values: {}, mood: {}, ...b, base, feel: { ...base }, mem: [], id: r.id, name: r.name, state: r.condition === 'hurt' ? 'ok' : r.condition || 'ok', ...(r.condition === 'hurt' ? { hurt: true } : {}), holds: [] }; }
  const gem = !b.joules && isGemName(r.name) ? { joules: [100, 150, 200][r.name.length % 3], held: b.held || 0 } : {};
  return clean({ height: 0, speed: 0, fragile: 3, ...b, ...gem, id: r.id, name: r.name, mass: r.weight ?? 1, now: r.condition || undefined });
}
function row(x, home) {
  const { id, name, state, holds, mass, now, cap, held, ...body } = x;
  // What somebody feels is added up from the facts they carry, so only where it began is kept.
  if (x.core !== undefined) { const { feel, mem: _, hurt, base, ...more } = body; return { id, kind: 'person', name, place_id: null, holder: null, ...home, condition: hurt && (state || 'ok') === 'ok' ? 'hurt' : state || 'ok', weight: null, body: { ...more, base: base || feel || {} } }; }
  if (cap) { body.joules = cap; body.held = held; } else if (held) body.held = held;
  return { id, kind: 'thing', name, place_id: null, holder: null, ...home, condition: now || '', weight: mass ?? 0.05, body: clean(body) };
}
export const asGem = t => ({ id: t.id, name: t.name, mass: t.mass, cap: t.joules, held: t.held || 0, ...(t.ench ? { ench: t.ench } : {}) });

/* ── One way, seen from one of its ends ─────────────────────── */
// Both ends share the record, so what opens on one side is open on the other.
export function wayFrom(p, from, nameOf) {
  const me = p.a === from ? 'a' : 'b', other = me === 'a' ? p.b : p.a, v = { path: p.id, id: other };
  const prop = (k, get, set) => Object.defineProperty(v, k, { enumerable: true, get, set });
  prop('name', () => p[`name_${me}`] || `back to ${nameOf(other)}`);
  prop('blocked', () => p.state === 'open' ? '' : p.obstacle || (p.state === 'locked' ? 'Locked.' : 'Blocked.'), t => { if (t) { p.obstacle = t; if (p.state === 'open') p.state = 'blocked'; } else { p.state = 'open'; p.condition = ''; } });
  prop('locked', () => p.state === 'locked');
  prop('now', () => p.condition || undefined, t => { p.condition = t || ''; });
  prop('key', () => p.key_id || undefined);
  prop('known', () => p.known !== false, t => { p.known = t; });
  prop('told', () => !!p.told, t => { p.told = t; });
  prop('land', () => p.land || undefined);
  prop('as', () => p.look?.as);              // the name the story gave a place nobody has drawn yet
  prop('spot', () => p.look?.[me], t => { p.look = { ...p.look, [me]: t }; });
  return v;
}

/* ── Places as they are written, turned into rows ───────────── */
export function rowsFrom(places) {
  const out = { places: [], things: [], paths: new Map() }, ids = new Set();
  const uniq = id => { let n = 2, x = id; while (ids.has(x)) x = `${id}-${n++}`; ids.add(x); return x; };
  for (const p of places) {
    const { id, name, things = [], people = [], exits = [], visited, ...body } = p;
    out.places.push({ id, name, visited: !!visited, body });
    for (const t of things) out.things.push(row({ ...t, id: uniq(t.id || `${id}.${slug(t.name)}`) }, { place_id: id }));
    people.forEach((raw, i) => {
      const { holds = [], ...x } = raw, q = x.rest ? x : newPerson(x, x.id || `${id}-p${i + 1}`); ids.add(q.id); out.things.push(row(q, { place_id: id }));
      for (const h of holds) out.things.push(row({ ...h, id: uniq(h.id || `${q.id}.${slug(h.name)}`) }, { holder: q.id }));
    });
    for (const e of exits) {
      const k = pathId(id, e.id), [a, b] = [id, e.id].sort(), w = out.paths.get(k) || { id: k, a, b, name_a: '', name_b: '', state: 'open', obstacle: '', key_id: null, condition: '', known: true, told: false, land: null, look: {} };
      w[a === id ? 'name_a' : 'name_b'] = e.name || '';
      if (e.blocked && w.state === 'open') { w.state = e.key ? 'locked' : 'blocked'; w.obstacle = e.blocked; }
      if (e.key) { w.key_id = e.key; w.state = e.blocked ? 'locked' : w.state; }
      if (e.hidden) w.known = false; if (e.land) w.land = e.land; if (e.now) w.condition = e.now; if (e.told) w.told = true;
      out.paths.set(k, w);
    }
  }
  return { places: out.places, things: out.things, paths: [...out.paths.values()] };
}

/* ── The map in memory for one turn ─────────────────────────── */
/* things: rows. Those near the hero carry a body, the rest only
   say who or what they are and where. */
export function makeMap({ places = [], things = [], paths = [] }) {
  const P = new Map(places.map(p => [p.id, { ...p }])), all = new Map(things.map(t => [t.id, t])), W = paths.map(p => ({ ...p }));
  const scenes = new Map(), was = new Map(), wasPath = new Map(W.map(p => [p.id, JSON.stringify(p)])), wasPlace = new Map([...P].map(([k, p]) => [k, JSON.stringify(p)]));
  let owner = null;                    // the world whose pack and party these are
  const nameOf = id => P.get(id)?.name || 'somewhere new';
  const pull = r => { const o = live(r); was.set(r.id, JSON.stringify(row(o, r.holder ? { holder: r.holder } : { place_id: r.place_id }))); return o; };
  const withHolds = o => { o.holds = [...all.values()].filter(r => r.holder === o.id && r.body && !was.has(r.id)).map(pull); return o; };

  const map = {
    places: P, paths: W, nameOf, rec: null,
    // What everybody here feels and remembers now, from the record.
    tint(people) { const rec = map.rec; if (rec) for (const p of people) { p.feel = feelOf(p.base ??= { ...p.feel }, rec.linksOf(p.id), rec.turn); p.mem = rec.of(p.id).slice(0, SHOWN).map(x => tellFact(rec, x)); } return people; },
    // Rows fetched later, when someone is brought from elsewhere or the hero moves on.
    add(more) { for (const t of more.things || []) if (!was.has(t.id)) all.set(t.id, t); for (const p of more.places || []) if (!P.has(p.id)) { P.set(p.id, { ...p }); wasPlace.set(p.id, JSON.stringify(p)); } for (const p of more.paths || []) if (!W.some(x => x.id === p.id)) { const q = { ...p }; W.push(q); wasPath.set(p.id, JSON.stringify(q)); } },
    // A way the story has truly made or found: dug, broken through, climbed to. One record, like any other.
    addWay(from, { name, to = '', land = null, blocked = '', inside = false, as = '' }) {
      const known = to && to !== from && (P.has(to) || W.some(x => x.id === pathId(from, to))) ? to : '', old = known && W.find(x => x.id === pathId(from, known));
      if (old) { const me = old.a === from ? 'a' : 'b'; if (old.state !== 'open') { old[`name_${me}`] = name; old.state = blocked ? 'blocked' : 'open'; old.obstacle = blocked; old.key_id = null; } old.known = true; return wayFrom(old, from, nameOf); }
      const mine = W.filter(x => new RegExp(`-w\\d+$`).test(x.a === from ? x.b : x.b === from ? x.a : '')).length; if (!known && mine >= 8) return null;
      const id = known || `${inside ? 'in' : 'out'}-${from.replace(/^(out|in)-/, '')}-w${mine + 1}`, [a, b] = [from, id].sort(), w = { id: pathId(from, id), a, b, name_a: '', name_b: '', state: blocked ? 'blocked' : 'open', obstacle: blocked, key_id: null, condition: '', known: true, told: false, land, look: as && !known ? { as } : {} };
      w[a === from ? 'name_a' : 'name_b'] = name; W.push(w); return wayFrom(w, from, nameOf);
    },
    loaded: id => scenes.has(id),
    scene(id) {
      if (scenes.has(id)) return scenes.get(id);
      const p = P.get(id) || (id === AWAY ? { id, name: 'somewhere near', body: {} } : null); if (!p) return null;
      const mine = [...all.values()].filter(r => r.place_id === id && r.body && !was.has(r.id));
      const s = { ...p.body, id, name: p.name, things: mine.filter(r => r.kind !== 'person').map(pull), people: mine.filter(r => r.kind === 'person').map(pull).map(withHolds) }; map.tint(s.people);
      Object.defineProperty(s, 'exits', { enumerable: true, get: () => W.filter(x => (x.a === id || x.b === id) && x.known !== false).map(x => wayFrom(x, id, nameOf)) });
      Object.defineProperty(s, 'hidden', { enumerable: false, get: () => W.filter(x => (x.a === id || x.b === id) && x.known === false).map(x => wayFrom(x, id, nameOf)) });
      scenes.set(id, s); return s;
    },
    // The hero's pack, gems and companions come from the same table.
    own(w) {
      owner = w; const mine = [...all.values()].filter(r => r.holder === HERO && r.body && !was.has(r.id)).map(pull);
      w.items = mine.filter(t => !t.joules); w.gems = mine.filter(t => t.joules).map(asGem); w.been = [...P.values()].filter(p => p.visited).map(p => p.id);
      const here = map.scene(w.place); w.party = here.people.filter(p => p.with); here.people = here.people.filter(p => !p.with);
      return here;
    },
    // Back to a remembered moment: the scene and pack as they were then.
    restore(w, place) {
      owner = w; const s = map.scene(place.id); s.things = place.things; s.people = place.people; if (place.noticed) s.noticed = place.noticed; else delete s.noticed;
      for (const e of place.exits) { const x = W.find(q => q.id === e.path); if (x) { const v = wayFrom(x, place.id, nameOf); v.blocked = e.blocked; if (e.locked) x.state = 'locked'; v.now = e.now; v.told = !!e.told; } }
      return s;
    },
    // A place they have been, by the name the story uses for it.
    called: name => [...P.values()].find(p => p.visited && exactly(p.name, name)),
    visit(id) { const p = P.get(id); if (p) p.visited = true; if (owner && !owner.been.includes(id)) owner.been.push(id); },
    // One turned out to be the other. The record keeps who they were.
    merged(from, to) { const r = all.get(from); if (r) { all.delete(from); (map.joined ||= []).push([from, to]); } },
    // Where one person or thing is, in words the storyteller can use.
    whereIs(id) {
      if (owner?.items.some(x => x.id === id) || owner?.gems.some(x => x.id === id)) return 'the hero carries it';
      for (const s of scenes.values()) { if (s.things.some(x => x.id === id)) return `it is in ${s.name}`; const h = s.people.concat(s.id === owner?.place ? owner.party : []).find(p => p.holds?.some(x => x.id === id)); if (h) return `${h.name} has it`; }
      const r = all.get(id); if (!r || was.has(id)) return 'nobody knows where it is'; return r.holder ? `${all.get(r.holder)?.name || 'someone'} has it` : `it is in ${nameOf(r.place_id)}`;
    },
    thingName(id) { for (const x of [...(owner?.items || []), ...[...scenes.values()].flatMap(s => s.things.concat(s.people.flatMap(p => p.holds || [])))]) if (x.id === id) return x.name; return all.get(id)?.name || 'its key'; },
    // Something that opens a way is one of a kind: it cannot turn up a second time.
    oneOfAKind(name) { const keys = new Set(W.map(p => p.key_id).filter(Boolean)); return !!find([...all.values()].filter(r => keys.has(r.id)), name); },
    // People known to be elsewhere.
    names: () => [...all.values()].filter(r => r.kind === 'person').map(r => r.name),
    people: () => [...all.values()].filter(r => r.kind === 'person' && r.condition !== 'dead').map(r => ({ id: r.id, name: r.name, core: r.body?.core || r.core || '', aka: r.body?.aka || r.aka || [], count: r.body?.count || r.count || 0, prov: !!(r.body?.prov || r.prov) })),
    // all: also those in places nobody has been to yet, for the director.
    elsewhere(all_ = false) {
      const here = new Set([...(owner?.party || []), ...(scenes.get(owner?.place)?.people || [])].map(p => p.id)), moved = new Map([...scenes].flatMap(([id, s]) => s.people.map(p => [p.id, id])));
      return [...all.values()].filter(r => r.kind === 'person' && r.condition !== 'dead' && !here.has(r.id)).map(r => ({ id: r.id, name: r.name, state: r.condition || 'ok', prov: !!(r.prov || r.body?.prov), core: r.core || r.body?.core || '', aka: r.aka || r.body?.aka || [], at: moved.get(r.id) || r.place_id }))
        .filter(r => { const p = P.get(r.at); return all_ || r.at === AWAY || (p && (p.visited || !(p.body.gen || p.body.back))); }).map(r => ({ ...r, where: r.at === AWAY ? 'somewhere near' : nameOf(r.at) }));
    },
    // Only what changed. Anything that was here and is nowhere now is gone.
    changes() {
      const now = new Map(), put = (x, home) => { x.id ||= newId(); now.set(x.id, row(x, home)); };
      const person = (p, at) => { put(p, { place_id: at }); for (const h of p.holds || []) put(h, { holder: p.id }); };
      for (const [id, s] of scenes) { for (const t of s.things) put(t, { place_id: id }); for (const p of s.people) person(p, id); }
      if (owner) { for (const t of owner.items) put(t, { holder: HERO }); for (const g of owner.gems) put(g, { holder: HERO }); for (const p of owner.party) person(p, owner.place); }
      const things = [...now.values()].filter(r => was.get(r.id) !== JSON.stringify(r)), gone = [...was.keys()].filter(id => !now.has(id));
      for (const [id, s] of scenes) { const p = P.get(id); if (p) p.body = clean({ ...p.body, noticed: s.noticed, scene: s.scene, trouble: s.trouble }); }
      const conds = things.filter(r => r.kind !== 'person').map(r => ({ id: r.id, name: r.name, now: r.condition || '', was: JSON.parse(was.get(r.id) || '{}').condition || '' })).filter(x => x.now !== x.was);
      return { conds, things, gone, paths: W.filter(p => wasPath.get(p.id) !== JSON.stringify(p)), places: [...P.values()].filter(p => wasPlace.get(p.id) !== JSON.stringify(p)) };
    },
    // After saving, what was saved is what is true.
    saved(c) { for (const r of c.things) was.set(r.id, JSON.stringify(r)); for (const id of c.gone) was.delete(id), all.delete(id); for (const p of c.paths) wasPath.set(p.id, JSON.stringify(p)); for (const p of c.places) wasPlace.set(p.id, JSON.stringify(p)); },
  };
  return map;
}

/* ── The way on, in plain words. Always from the table ──────── */
const cap = t => t ? t[0].toUpperCase() + t.slice(1) : t;
export const hasKey = (w, x) => !!x.key && (w.items.some(i => i.id === x.key) || w.party.some(p => (p.state || 'ok') === 'ok' && p.holds?.some(i => i.id === x.key)));
export function shutText(w, x) { return !x.blocked ? '' : x.key && hasKey(w, x) ? 'Locked. You have the key.' : x.blocked; }
// Where it goes, if the hero has been there or was told.
export const leadsTo = (map, w, x) => w.been.includes(x.id) || x.told ? map.nameOf(x.id) : '';
export const WAYS = 'Ways you know from here:';
export function waysText(map, w, place) {
  return `${WAYS}\n${place.exits.map(x => { const to = /^back to /.test(x.name) ? '' : leadsTo(map, w, x), shut = shutText(w, x); return `• ${cap(x.name)}${to ? `, to ${to}` : ''}${shut ? `. ${shut}` : ''}`; }).join('\n')}`;
}
export const withoutWays = t => t.split(`\n\n${WAYS}`)[0];

/* ── Between these rows and the table of entities ──────────── */
export function toEntity(r, page = 0) {
  const none = { is_hero: false, aliases: [], description: '', wants: '', abilities: '', loyal_to_id: null, health: null, member_count: null, part_of_id: null, location_id: null, held_by_id: null, mass_kg: null, height_m: null, speed_m_s: null, visited: false, status: 'active', merged_into_id: null, from_page: page };
  if (r.kind === 'place' || r.visited !== undefined) { const { look = '', ...body } = r.body || {}; return { ...none, id: r.id, kind: 'place', name: r.name || r.id, description: look || '', visited: !!r.visited, body }; }
  const { core = '', wants = '', can = '', loyal = null, count = null, part = null, aka = [], prov, height, speed, ...body } = r.body || {}, home = { location_id: r.holder ? null : r.place_id, held_by_id: r.holder || null, status: prov ? 'provisional' : 'active' };
  if (r.kind === 'person') return { ...none, ...home, id: r.id, kind: count ? 'group' : 'person', name: r.name, aliases: aka, description: core || '', wants: wants || '', abilities: can || '', loyal_to_id: loyal, health: r.condition || 'ok', member_count: count, part_of_id: part, body };
  return { ...none, ...home, id: r.id, kind: 'thing', name: r.name, mass_kg: r.weight ?? null, height_m: height ?? null, speed_m_s: speed ?? null, body };
}

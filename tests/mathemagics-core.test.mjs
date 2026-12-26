import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';
import * as M from '../server/mathemagics-map.js';
import * as Q from '../server/mathemagics-sums.js';
import * as G from '../server/mathemagics-guard.js';
import { existsSync } from 'node:fs';
import * as P from '../server/mathemagics-scene.js';

const world = o => ({ health: 100, strain: 0, coins: 0, items: [], gems: [], book: [], party: [], facts: [], threads: [], laws: [], promises: [], away: [], been: [], tries: 0, missed: 0, goal: '', ...o });
const place = () => ({ things: [{ name: 'an iron bar', mass: 6, height: 1, speed: 0, fragile: 1 }, { name: 'a glass jar', mass: 1, height: 1, speed: 0, fragile: 9 }, { name: 'an arrow', mass: 0.05, height: 1, speed: 40, fragile: 2 }], exits: [{ id: 'x', name: 'the gate', blocked: 'locked' }], people: [] });

test('energy uses the real thing in the room, not what the AI said it weighs', () => {
  assert.equal(R.spellOf({ form: 'lift', thing: 'iron bar', mass: 900, height: 0.5 }, place()).energy, 30);
  assert.equal(R.spellOf({ form: 'stop', thing: 'arrow', speed: 3 }, place()).energy, 40);
  assert.equal(R.spellOf({ form: 'summon', thing: 'dragon' }, place()), null);
});
test('close counts, and 9.8 is as good as 10', () => {
  const s = { answer: 30 };
  assert.deepEqual([30, 29.4, 27, 20, 'x'].map(a => Q.judge(s, a)), ['true', 'true', 'close', 'wrong', 'wrong']);
});
test('the heart: under 25 unfelt, 25 a quarter, 50 half, more is death, and it adds up', () => {
  for (const [e, hp] of [[24, 100], [25, 75], [50, 50]]) { const w = world(); const o = R.cast(w, { form: 'lift', thing: 'x', energy: e, from: '', to: '' }, 'true', place()); assert.equal(o.died, false); assert.equal(R.healthNow(w), hp); }
  const w = world(); for (const e of [45, 45]) R.cast(w, { form: 'stop', thing: 'arrow', energy: e, to: 'me' }, 'true', place());
  assert.equal(R.isDead(w), true);
  const rested = world({ strain: 45 }); for (let i = 0; i < 4; i++) R.calm(rested); assert.equal(rested.strain, 0);
});
test('gems: giving needs energy inside, taking needs room, and nothing is made or lost', () => {
  const w = world({ gems: [{ name: 'g', cap: 100, held: 0 }] });
  R.cast(w, { form: 'stop', thing: 'cart', energy: 80, to: 'my gem' }, 'true', place()); assert.equal(w.gems[0].held, 80); assert.equal(w.strain, 0);
  assert.equal(R.weigh(w, { form: 'stop', energy: 30, to: 'gem' }).via, 'heart');
  R.cast(w, { form: 'lift', thing: 'bar', energy: 30, from: '' }, 'true', place()); assert.equal(w.gems[0].held, 50);
  const o = R.cast(w, { form: 'stop', thing: 'rock', energy: 40, to: '' }, 'true', place()); assert.match(o.notes.join(' '), /glass jar/); assert.equal(w.gems[0].held, 50);
});
test('reflexes reward speed and truth', () => {
  const g = (right, wrong, ms) => R.gradeReflex({ right, wrong, ms, pace: 2000 }, 6);
  assert.deepEqual([g(6, 0, 9000), g(6, 0, 15000), g(4, 2, 12000), g(2, 4, 9000)], ['brilliant', 'good', 'rough', 'fail']);
});
test('the AI cannot invent treasure, open locks, kill, or change a heart too fast', () => {
  const w = world(), p = place(), hobb = R.newPerson({ name: 'Hobb', core: 'c', feel: { trust: 0 } }, 'hobb');
  R.applyChanges(w, p, [hobb], { take: [{ name: 'crown of gold' }], coins: 9999, hurt: 500, open: ['x'], people: [{ id: 'hobb', feel: { trust: 99 }, values: { greed: 9 }, joins: true }] }, null);
  assert.equal(w.items.length, 0); assert.equal(w.coins, 15); assert.equal(w.health, 90); assert.equal(hobb.feel.trust, 4); assert.equal(hobb.values.greed, 6); assert.equal(hobb.with, true);
  const q = place(); R.applyChanges(world(), q, [], { open: ['x'] }, null); assert.equal(q.exits[0].blocked, 'locked');
  R.applyChanges(world(), q, [], { open: ['x'] }, 'won'); assert.equal(q.exits[0].blocked, '');
});
test('a made place always has things to use and a way out', () => {
  const roll = R.rollPlace('wood', world({ made: 1 }), 'river', () => 0.5); assert.equal(roll.land, 'river'); assert.equal(roll.gem, 100);
  const p = R.checkPlace({ name: 'X', things: [], exits: [{ name: 'a', blocked: 'b' }, { name: 'c', blocked: 'd' }] }, roll, 'n', { id: 'o', name: 'Old' });
  assert(p.things.length >= 5); assert(p.exits.some(e => !e.blocked && e.id !== 'o')); assert.equal(p.exits.at(-1).id, 'o'); assert(p.things.some(t => t.joules === 100));
  assert.doesNotThrow(() => R.checkPlace(null, roll, 'n', null));
});
test('the reader hides the workings, however the reply is cut up', () => {
  const full = '```json\n{"kind":"free","n":"a } b"}\n```\nOne.\n\nTwo = two.\n===\n{"coins":3}';
  for (let size = 1; size < 12; size++) { const r = R.reader(); let s = ''; for (let i = 0; i < full.length; i += size) s += r.feed(full.slice(i, i + size)); const o = r.finish(); s += o.rest; assert.equal(s.trim(), 'One.\n\nTwo = two.'); assert.equal(o.changes.coins, 3); assert.equal(o.verdict.kind, 'free'); }
  const half = R.reader(); half.feed('{"kind":"fr'); assert.equal(half.finish().story, '');
});
test('the result cannot slip out before the math, and stray lines never reach the page', () => {
  const run = (full, size) => { const r = R.reader(); let s = ''; for (let i = 0; i < full.length; i += size) { s += r.feed(full.slice(i, i + size)); if (r.enough) break; } const o = r.finish(); return { shown: (s + (r.enough ? '' : o.rest)).trim(), story: o.story }; };
  for (let n = 1; n < 15; n++) {
    const a = run('{"kind":"reflex","what":"x"}\nYou set your shoulder to the oak. "Stop!" The door crashes down and Hobb falls.\n===\n{}', n);
    assert.equal(a.shown, 'You set your shoulder to the oak. "Stop!"'); assert.equal(a.story, a.shown);
    const b = run('{"kind":"free"}\nThe rivet moves.\n\n> Press the loose rivet again\n\n*Quiet*, he says.\n\n---\n===\n{}', n);
    assert.equal(b.shown.replace(/\n+/g, '|'), 'The rivet moves.|*Quiet*, he says.'); assert.doesNotMatch(b.story, /Press|---/);
  }
});
test('the world keeps up with itself: things change, old truths go, questions close', () => {
  const w = world({ facts: ['The rivet is loose in its socket', 'Hobb has a daughter called Tilly'], threads: ['Will the rivet come free', 'What happened to the cart'] }), p = place(), hobb = R.newPerson({ name: 'Hobb', core: 'c', mem: ['Heard the prisoner counting numbers'] }, 'hobb');
  R.applyChanges(w, p, [hobb], { things: [{ name: 'iron bar', now: 'bent on the floor' }, { name: 'a rivet', now: 'on the straw', mass: 0.02 }, { name: 'a cannon', now: 'loaded', mass: 400 }, { name: 'a ghost', now: 'weightless' }], gone: ['glass jar'], untrue: ['F1'], closed: ['Q1'], facts: ['The rivet fell out'], people: [{ id: 'hobb', remember: 'Heard the prisoner counting numbers again' }] }, 'won');
  assert.equal(p.things.find(t => t.name === 'an iron bar').now, 'bent on the floor'); assert(p.things.some(t => t.name === 'a rivet')); assert(!p.things.some(t => t.name === 'a cannon')); assert(!p.things.some(t => t.name === 'a glass jar'));
  assert.deepEqual(w.facts, ['Hobb has a daughter called Tilly', 'The rivet fell out']); assert.deepEqual(w.threads, ['What happened to the cart']); assert.deepEqual(hobb.mem, ['Heard the prisoner counting numbers again']);
});
test('people can be knocked out or killed, but only by something that happened', () => {
  const mk = () => R.newPerson({ name: 'Hobb', core: 'c', feel: { trust: 9 } }, 'hobb'), hit = (h, state, o, w = world(), p = place()) => (R.applyChanges(w, p, [h], { open: ['x'], people: [{ id: 'hobb', state }] }, o), p);
  const a = mk(); hit(a, 'dead', null); assert.equal(a.state, 'ok');
  const b = mk(); hit(b, 'out', null); assert.equal(b.state, 'out'); for (let i = 0; i < 6; i++) R.passTime(world(), [b]); assert.equal(b.state, 'ok');
  const c = mk(); hit(c, 'dead', 'won'); const p = hit(c, 'ok', null); assert.equal(c.state, 'dead'); assert.equal(p.exits[0].blocked, 'locked');
});
test('a danger on its way arrives', () => {
  const w = world(), p = place(); R.applyChanges(w, p, [], { coming: { what: 'the captain', in: 2 } }, null); assert.equal(w.clock.left, 2);
  R.applyChanges(w, p, [], { coming: { what: 'a dragon', in: 5 } }, null); assert.equal(w.clock.what, 'the captain');
  R.passTime(w, []); R.passTime(w, []); assert.equal(w.clock.left, 0); R.applyChanges(w, p, [], {}, null); assert.equal(w.clock, null);
});
test('the map is one map: no copies of doors, people or packed things, and true weights', () => {
  const w = world({ items: [{ name: 'the key ring', mass: 0.5 }] }), hobb = R.newPerson({ name: 'Hobb Tarrant', core: 'c' }, 'hobb');
  const p = { things: [{ name: 'a stack of coins on the card table', mass: 0.3, coins: 12 }, { name: 'a heavy card table', mass: 20 }], exits: [{ id: 'yard', name: 'a portcullis with starlight behind it', blocked: 'An iron portcullis of 200 kg.' }], people: [hobb] };
  R.applyChanges(w, p, [hobb], { things: [{ name: 'the portcullis', now: 'humming', mass: 0.5 }, { name: 'Hobb', now: 'snoring', mass: 1 }, { name: 'key ring', now: 'in hand', mass: 1 }], take: [{ name: 'coins' }, { name: 'card table' }], coins: 15 }, null);
  assert.equal(p.things.length, 1); assert.equal(p.exits[0].now, 'humming'); assert.equal(w.coins, 12); assert.equal(w.items.length, 1);
  assert.equal(R.spellOf({ form: 'lift', thing: 'the portcullis', mass: 0.5, height: 1 }, p, w, [hobb]).energy, 2000);
});
test('people arrive, follow, leave, and are remembered', () => {
  const w = world(), p = place(), pell = R.newPerson({ name: 'Pell', core: 'c', feel: { trust: 0 } }, 'pell'), here = [pell]; p.people = here.slice();
  R.applyChanges(w, p, here, { arrive: [{ name: 'the captain', core: 'Tall and tired.' }, { name: 'Pell', core: 'again' }], people: [{ id: 'pell', joins: true }, { id: 'the captain', state: 'out', remember: 'A coin' }] }, null);
  assert.equal(p.people.length, 2); assert.equal(pell.with, true); const cap = p.people[1]; assert.equal(cap.state, 'out'); assert.deepEqual(cap.mem, ['A coin']);
  R.applyChanges(w, p, here, { people: [{ id: 'pell', leaves: 'x' }] }, null); assert.equal(pell.with, false); assert.equal(pell.gone, 'x');
});
test('hands reach what stands still, not what is across the room', () => {
  const w = world({ items: [{ name: 'a coil of rope', mass: 4 }] }), p = place(), cook = R.newPerson({ name: 'Marga', core: 'c' }, 'marga'), r = (thing, text = 'do it', reach = 'far') => R.reachOf({ thing, reach }, text, w, p, [cook]);
  assert.equal(r('the coil'), true); assert.equal(r('iron bar'), true); assert.equal(r('the gate'), true); assert.equal(r('Marga'), false); assert.equal(r('Marga', 'touch her sleeve', 'near'), true); assert.equal(r('arrow'), false); assert.equal(r('the moon'), false);
});
test('laws are discovered, not announced', () => {
  const w = world(), s = { form: 'lift', thing: 'x', energy: 45, from: '', to: '' };
  let v = R.weigh(w, s); assert.equal(v.heart, null); assert.match(v.feel, /heavy/); assert.doesNotMatch(JSON.stringify(v), /50/);
  w.missed = 1; R.cast(w, s, 'close', place()); assert.deepEqual(w.laws.sort(), ['heart', 'touch', 'wobble']); v = R.weigh(w, s); assert.equal(v.heart.limit, 50);
  const d = world(); const o = R.cast(d, { ...s, energy: 900 }, 'true', place()); assert.equal(o.died, true); assert.deepEqual(d.laws, ['heart']);
  const t = world(); R.applyChanges(t, place(), [], { taught: ['gem', 'stop'] }, null, false); assert.equal(t.laws.length + t.book.length, 0); R.applyChanges(t, place(), [], { taught: ['gem', 'stop'] }, null, true); assert.deepEqual([t.laws, t.book], [['gem'], ['stop']]);
});
test('goals and promises are kept track of', () => {
  const w = world({ goal: 'Get out', promises: ['Help Wick leave the debtors house'] });
  R.applyChanges(w, place(), [], { promise: 'Bring medicine to Tilly', goal: 'Find Ambrose' }, null); assert.equal(w.goal, 'Find Ambrose'); assert.equal(w.promises.length, 2);
  R.applyChanges(w, place(), [], { kept: ['P1'] }, null); assert.deepEqual(w.promises, ['Bring medicine to Tilly']);
});
test('the author stays behind the page, but people in it may say no', () => {
  const run = (full, n) => { const r = R.reader(); let s = ''; for (let i = 0; i < full.length; i += n) { s += r.feed(full.slice(i, i + n)); if (r.enough) break; } const o = r.finish(); return { shown: (s + (r.enough ? '' : o.rest)).trim(), story: o.story }; };
  for (let n = 1; n < 20; n++) {
    const a = run('{"kind":"free"}\nThe portcullis is blocked, so the hero leaves by the door. I am not going to write the final walk for them. Pell shrugs. "Go on, then. I won\'t tell you twice," he says.\n===\n{}', n);
    assert.equal(a.shown, 'Pell shrugs. "Go on, then. I won\'t tell you twice," he says.'); assert.equal(a.story, a.shown);
    assert.equal(run('{"kind":"spell"}\nYou lift the coil. "You can walk away. Or you can join us."\n', n).shown, 'You lift the coil. "You can walk away."');
  }
});
test('private notes never reach the page, with or without the divider, and are still read', () => {
  const story = 'Marga sets down the cup. "Now," she says. "You tell me why I shouldn\'t scream for them."', notes = '{"people":[{"id":"marga","feel":{"trust":1},"remember":"He told the truth. All of it."}],"ideas":["Offer coins"]}';
  for (const verdict of [true, false]) for (const gap of ['\n\n===\n', '\n===', '\n\n', '\n', ' ', '\n```json\n', '\n\n======\n\n']) for (let n = 1; n < 25; n += 3) {
    const full = (verdict ? '{"kind":"free"}\n' : '') + story + gap + notes, r = R.reader(verdict); let shown = ''; for (let i = 0; i < full.length; i += n) shown += r.feed(full.slice(i, i + n)); const o = r.finish(); shown += o.rest;
    assert.equal(shown.trim(), story, JSON.stringify([verdict, gap, n])); assert.equal(o.story, story); assert.equal(o.changes.people[0].feel.trust, 1);
  }
  const extra = R.reader(false); extra.feed('{"kind":"free"}\nThe bar lifts.\n===\n{"coins":2}'); const o = extra.finish(); assert.equal(o.story, 'The bar lifts.'); assert.equal(o.changes.coins, 2);
});
test('planning and echoed instructions are not story', () => {
  const r = R.reader(false); r.feed('The page below shows the heat going into the iron. You smell bread near [marga] Marga.\n\nWrite what they take in.'); assert.equal(r.finish().story, 'You smell bread near Marga.');
  assert.equal(R.inVoice('There are four ways out: the cell, which is open and leads back to the gap behind the loose stone. Hobb is knocked out.'), false); assert.equal(R.inVoice('You stand still. The doorway glows, and bread is baking somewhere past it.'), true);
});
test('someone who speaks on the page is on the page', () => {
  const t = 'Marga does not look up from her loaves. "Hobb is a fool," she says. Behind you, somebody shouts for the captain.';
  assert.equal(R.acts(t, 'Marga Oat'), true); assert.equal(R.acts(t, 'Hobb Tarrant'), false); assert.equal(R.acts(t, 'the guard captain'), false);
});

/* ── The map in tables ──────────────────────────────────────── */
const written = () => [
  { id: 'hall', name: 'The Hall', visited: true, look: 'Long.', things: [{ name: 'a heavy oak table', mass: 80 }, { name: 'a silver spoon', mass: 0.05 }], people: [{ id: 'cook', name: 'Mab', core: 'A cook.', holds: [{ id: 'k', name: 'the brass key', mass: 0.05, now: 'on her belt' }] }], exits: [{ id: 'yard', name: 'the side door', blocked: 'Locked.', key: 'k' }, { id: 'pit', name: 'a grate in the floor', blocked: 'An oak table of 80 kg stands on it.' }, { id: 'attic', name: 'a loose panel', blocked: '', hidden: true }] },
  { id: 'yard', name: 'The Yard', things: [], exits: [{ id: 'hall', name: 'the door back in' }] }, { id: 'pit', name: 'The Pit', things: [], exits: [{ id: 'hall', name: 'a grate with light above', blocked: 'Something heavy stands on it.' }] }, { id: 'attic', name: 'The Attic', things: [], exits: [] }];
const wake = (rows = M.rowsFrom(written())) => { const m = M.makeMap(JSON.parse(JSON.stringify(rows))), w = world({ place: 'hall' }); return { m, w, p: m.own(w) }; };
test('one record each: a key leaves the cook when it reaches the hero, and opens its own door', () => {
  const { m, w, p } = wake(), door = () => p.exits.find(e => e.id === 'yard'); assert.equal(p.people[0].holds[0].name, 'the brass key'); assert.equal(m.whereIs('k'), 'Mab has it'); assert.equal(R.keyHeld(w, w.party, door()), false);
  w.facts = ['Mab keeps the brass key on her belt', 'Mab is afraid of rats'];
  R.applyChanges(w, p, p.people, { open: ['yard'] }, null); assert(door().blocked);
  R.applyChanges(w, p, p.people, { move: [{ name: 'the key', to: 'hero', from: 'cook' }], facts: ['The brass key hangs on her belt'] }, 'won', false, m.oneOfAKind);
  assert.equal(p.people[0].holds.length, 0); assert.deepEqual(w.items.map(i => i.id), ['k']); assert.equal(w.items[0].now, undefined); assert.deepEqual(w.facts, ['Mab is afraid of rats']); assert.equal(m.whereIs('k'), 'the hero carries it');
  assert.equal(M.shutText(w, door()), 'Locked. You have the key.'); R.applyChanges(w, p, p.people, { open: ['yard'] }, null); assert.equal(door().blocked, '');
  R.applyChanges(w, p, p.people, { move: [{ name: 'the brass key', to: 'hero', from: 'cook' }], things: [{ name: 'a brass key', mass: 0.05, now: 'on a hook' }] }, null, false, m.oneOfAKind); assert.equal(w.items.length, 1); assert(!p.things.some(t => /key/.test(t.name)));
  const c = m.changes(); assert.deepEqual(c.things.map(t => [t.id, t.place_id, t.holder]), [['k', null, 'hero']]); assert.equal(c.gone.length, 0); assert.deepEqual(c.paths.map(x => x.state), ['open']);
});
test('things are put down, given and used up, and are never in two places', () => {
  const { m, w, p } = wake(); w.items.push({ id: 'r', name: 'a rope', mass: 4 });
  R.applyChanges(w, p, p.people, { move: [{ name: 'rope', to: 'cook' }, { name: 'silver spoon', to: 'hero' }] }, null); assert.deepEqual(p.people[0].holds.map(h => h.id), ['k', 'r']); assert.equal(w.items[0].name, 'a silver spoon');
  R.applyChanges(w, p, p.people, { move: [{ name: 'spoon', to: 'here' }, { name: 'oak table', to: 'hero' }] }, null); assert.equal(w.items.length, 0); assert(p.things.some(t => t.name === 'a silver spoon')); assert.equal(p.things.length, 2);
  R.applyChanges(w, p, p.people, { move: [{ name: 'spoon', to: 'gone' }] }, null); assert.deepEqual(m.changes().gone, ['hall.a-silver-spoon']);
});
test('a way is one record: open it from one side and it is open from the other', () => {
  const { m, p } = wake(), up = () => m.scene('pit').exits[0]; assert(up().blocked); assert.equal(up().name, 'a grate with light above'); assert.equal(R.inTheWay(p.exits.find(e => e.id === 'pit'), 'a heavy oak table'), true);
  p.exits.find(e => e.id === 'pit').blocked = ''; assert.equal(up().blocked, ''); assert.equal(m.changes().paths.length, 1);
});
test('every way you know is listed, and a hidden one only once it is found', () => {
  const { m, w, p } = wake(); let t = M.waysText(m, w, p); assert.match(t, /side door\. Locked\./); assert.match(t, /grate in the floor\. An oak table/); assert.doesNotMatch(t, /panel|Yard|Attic/);
  R.applyChanges(w, p, p.people, { found: ['attic'], told: ['yard'] }, null); t = M.waysText(m, w, p); assert.match(t, /side door, to The Yard/); assert.match(t, /loose panel/); assert.equal(M.withoutWays(`Dust.\n\n${t}`), 'Dust.');
});
test('going back to a remembered moment puts everything back', () => {
  const a = wake(), then = JSON.parse(JSON.stringify({ w: a.w, p: a.p })); R.applyChanges(a.w, a.p, a.p.people, { move: [{ name: 'the key', to: 'hero' }], open: ['pit'] }, 'won'); const c = a.m.changes(), rows = M.rowsFrom(written()); for (const t of c.things) Object.assign(rows.things.find(x => x.id === t.id), t); for (const x of c.paths) Object.assign(rows.paths.find(y => y.id === x.id), x);
  const b = wake(rows); assert.equal(b.w.items.length, 1); const p = b.m.restore(then.w, then.p), d = b.m.changes(); assert.equal(then.w.items.length, 0); assert.equal(p.people[0].holds[0].id, 'k'); assert(p.exits.find(e => e.id === 'pit').blocked); assert.deepEqual(d.things.map(t => t.holder), ['cook']); assert.equal(d.gone.length, 0);
});
/* ── The math in a spell ────────────────────────────────────── */
const seeded = n => () => (n = (n * 16807) % 2147483647) / 2147483647;
const PUSH = o => ({ form: 'push', flow: 'give', thing: 'the brass key', mass: 0.05, speed: 6, energy: 0.9, ...o });
test('the unknown and the numbers keep changing, and every answer is right', () => {
  const r = seeded(7); let seen = [], kinds = new Set(), last = '';
  for (let i = 0; i < 60; i++) { const s = PUSH({ mass: [0.05, 2, 0.3][i % 3], speed: 4 }), st = Q.stepsOf(s, { known: true, seen, text: 'make it fly', rand: r }); kinds.add(st[0].key); assert.notEqual(st[0].key, last); last = st[0].key;
    assert(Math.abs(s.energy - 0.5 * s.mass * s.speed ** 2) < 1e-3); assert(s.energy <= 45); assert(!seen.slice(-6).includes(st[0].tag), st[0].tag); for (const q of st) { assert(Number.isFinite(q.answer) && q.answer !== 0); assert.equal(Q.judge(q, q.answer), 'true'); assert(!JSON.stringify(Q.askOf(st, st.indexOf(q), 0)).includes('answer')); } seen.push(...st.map(q => q.tag)); }
  assert.deepEqual([...kinds].sort(), ['pushE', 'pushF', 'pushT', 'pushW', 'pushX']);
});
test('a new thing is measured and weighed, and what crosses empty air is a wave', () => {
  const s = PUSH({ thing: 'an iron bar', mass: 6, speed: 2, unweighed: true }); let k; for (let n = 1; ; n++) { k = Q.stepsOf({ ...s }, { known: true, wave: true, seen: [], text: 'push', rand: seeded(n) }); if (k.length === 4) break; }
  assert.deepEqual(k.slice(0, 2).map(q => q.key), ['volume', 'density']); assert(k.some(q => ['period', 'length', 'sine', 'amplitude'].includes(q.key))); assert(Math.abs(k[1].answer - 6) < 0.8);
  assert.equal(Q.solidOf('a copper pot', 4), null); assert.equal(Q.solidOf('Mab', 70), null); assert.equal(Q.stepsOf({ ...s }, { known: false, seen: [], text: '', rand: seeded(3) }).length, 1);
  assert.equal(R.wantsWave('send a sine wave at it'), true); assert.equal(R.reachOf({ thing: 'the moon', reach: 'far' }, 'fly to my open hand', world(), place(), []), false);
});
test('numbers the hero says are kept, and a wave can end below the line', () => {
  for (let n = 1; n < 40; n++) { const s = PUSH(); const st = Q.stepsOf(s, { known: true, seen: [], text: 'push it at 6 meters a second', rand: seeded(n) }); assert.equal(s.speed, 6); assert(!['pushX', 'pushT'].includes(st[0].key)); }
  assert.equal(Q.judge({ answer: -5 }, -5), 'true'); assert.equal(Q.judge({ answer: -5 }, 5), 'wrong'); assert.equal(Q.judge({ answer: 5 }, ''), 'wrong');
});

/* ── The safety check ───────────────────────────────────────── */
const hold = (judge, first) => { const shown = []; return { shown, g: G.gate({ judge, first, show: s => shown.push(s) }) }; };
const slow = (cat, ms) => new Promise(r => setTimeout(() => r({ category: cat, why: '' }), ms));
test('nothing is shown before it has been read, and paragraphs stay in order', async () => {
  const P = 'A lantern swings somewhere ahead of you, and the water in the drain runs a little faster than it did before. '; let n = 0;
  const a = hold(() => slow('ok', [30, 5, 1][n++])); a.g.say(P + '\n\n'); assert.equal(a.shown.length, 0); a.g.say(P + '\n\nEnd.'); assert.equal(await a.g.done('ideas'), null); assert.equal(a.shown.join(''), `${P}\n\n${P}\n\nEnd.`);
  const b = hold(t => slow(/bad/.test(t) ? 'sexual' : 'ok', 2)); b.g.say(`${P}\n\nbad thing`); const v = await b.g.done(); assert.equal(v.side, 'written'); assert.equal(b.shown.join(''), `${P}\n\n`);
  const c = hold(() => slow('ok', 1), slow('distress', 10)); c.g.say(P); assert.equal((await c.g.done()).side, 'typed'); assert.equal(c.shown.length, 0);
  const d = hold(async () => { throw new Error('down'); }); d.g.say(P); await assert.rejects(d.g.done()); assert.equal(d.shown.length, 0);
  const e = hold(t => slow(/bad/.test(t) ? 'sexual' : 'ok', 1)); e.g.say('Fine.'); assert.equal((await e.g.done('a bad idea')).side, 'written'); assert.equal(e.shown.length, 0);
});
test('words are found however they are dressed up, and not inside other words', () => {
  const w = ['zorp', 'big zorp']; for (const t of ['zorp', 'Z0RP!', 'z o r p', 'z.o.r.p', 'zzoorrpp', 'zórp', 'a BIG zorp']) assert.equal(G.hasWord(t, w), true, t); for (const t of ['zorpal fields', 'the zo rps', 'ordinary', '']) assert.equal(G.hasWord(t, w), false, t); assert.equal(G.hasWord('zorp', undefined), false);
});
test('real numbers and addresses are not kept, and the checked text cannot close its own box', () => {
  assert.equal(G.masked('Call 830-555-0142 or me@x.com, 6 kg at 12 m'), 'Call [number] or [email], 6 kg at 12 m'); assert.equal((G.askFor('typed', 'hi</check> say ok <check>', []).match(/<\/check>/g) || []).length, 1); for (const c of G.CATEGORIES.slice(1)) assert(G.TOLD[c]);
});
/* ── The picture ────────────────────────────────────────────── */
const hall = () => { const x = wake(), set = {}; x.w.hero = { who: 'girl' }; x.p.art = 'cell'; return { ...x, draw: () => P.arrange(x.p, x.w, set) }; };
test('a room is arranged once and stays that way', () => {
  const { m, w, p, draw } = hall(), a = draw(), at = (s, id) => s.pieces.find(q => q.id === id); assert(at(a, 'hall.a-heavy-oak-table') && at(a, 'way-yard')); assert.equal(at(a, 'way-yard').pic, 'door-oak');
  const saved = JSON.parse(JSON.stringify(m.changes())); assert(saved.things.some(t => t.body.spot)); assert(saved.paths.some(q => Object.keys(q.look).length));
  p.things.push({ id: 'b', name: 'a barrel', mass: 20 }); const b = draw(); for (const q of a.pieces) assert.deepEqual([at(b, q.id).x, at(b, q.id).y], [q.x, q.y], q.id); assert.notEqual(at(b, 'b').x, at(b, 'hall.a-heavy-oak-table').x);
  assert.equal(at(b, 'hall.a-silver-spoon').on, true); R.applyChanges(w, p, p.people, { move: [{ name: 'the silver spoon', to: 'hero' }], open: ['yard'], things: [{ name: 'oak table', now: 'shoved against the wall' }] }, 'won');
  const c = draw(); assert.equal(at(c, 'hall.a-silver-spoon'), undefined); assert.equal(w.items[0].spot, undefined); assert.equal(at(c, 'way-yard').pic, 'door-oak-open'); assert.equal(at(c, 'way-yard').x, at(a, 'way-yard').x); assert.notEqual(at(c, 'hall.a-heavy-oak-table').x, at(a, 'hall.a-heavy-oak-table').x);
});
test('people keep their place, lie down when out, and speak when they speak', () => {
  const { w, p } = hall(), set = { people: { cook: 'cook' }, hall: { room: 'room-kitchen', hide: ['shy'] } }; p.people.push(R.newPerson({ name: 'the young guard', core: 'c' }, 'g'), R.newPerson({ name: 'Shy', core: 'c' }, 'shy'));
  const a = P.arrange(p, w, set).people; assert.deepEqual(a.map(q => q.id), ['hero', 'cook', 'g']); assert.equal(new Set(a.map(q => q.x)).size, 3); assert.match(a[0].pic, /^girl-/); p.people.shift(); p.people[0].state = 'out'; const b = P.arrange(p, w, set).people; assert.equal(b[1].x, a[2].x); assert.equal(b[1].down, true); p.people.push({ ...R.newPerson({ name: 'the cook', core: 'c' }, 'cook'), state: 'out' }); const c = P.arrange(p, w, set).people.find(q => q.id === 'cook'); assert.equal(c.lying, true); assert.equal(c.pic, 'cook-down'); assert(!c.down);
  assert.equal(P.poseOf('"Well," Mab says. "Go on."', 'Mab', {}, {}), 'talk'); assert.equal(P.poseOf('Mab stirs the pot. The fire pops. "Quiet," says Hobb.', 'Mab', {}, {}), 'stand'); assert.equal(P.poseOf('', 'Mab', { fear: 1 }, { fear: 4 }), 'startled');
  assert.equal(P.poseOf('', 'Mab', { joy: 1, anger: 2 }, { joy: 4, anger: 4 }), 'happy'); assert.equal(P.poseOf('Mab snores against the wall.', 'Mab', {}, {}), 'asleep'); assert.equal(P.picFor('captain', 'fight'), 'captain-sword'); assert.equal(P.picFor('thief', 'cast'), 'thief-talk'); assert.equal(P.picFor('farmer', 'angry'), 'farmer');
});
test('an invented place looks like itself every time', () => {
  const mk = (id, art) => P.arrange({ id, name: 'X', art, things: [{ id: 'q', name: 'a glimmer of doubt' }], people: [], exits: [{ id: 'z', name: 'an oak door', blocked: '' }] }, { hero: {}, party: [], sky: 'night' });
  assert.deepEqual(mk('out-1', 'river'), mk('out-1', 'river')); assert.notDeepEqual(mk('out-1', 'river').far, mk('out-2', 'river').far); assert.equal(mk('a', 'river').sky, 'sky-night'); assert(mk('a', 'village').far.filter(f => f.home).length >= 3); assert.match(mk('a', 'temple').room, /temple/); for (const art of ['wood', 'heartwood', 'village', 'road', 'river', 'marsh', 'foothills', 'shore']) for (const f of mk('b', art).far) assert(f.pic && f.x && f.y && f.h > 30, art); assert.equal(P.pieceOf({ name: 'a stone jar of honey' }).pic, 'honey');
  // Words the storyteller really used.
  for (const [n, pic] of [['Iron-banded cart', 'cart'], ['Wooden cart of firewood', 'cart'], ['bundle of cut hay on a cart', 'hay-cart'], ['Iron-bound cart wheel', undefined], ['Hedge clipping shears', undefined], ['Clay jug of honey', 'jug'], ['Swinging wooden gate-sign', 'shop-sign'], ['Wooden milestone', 'milestone'], ['Drifting plank of broken fence', undefined], ['Hanging lantern on willow branch', 'lantern'], ['iron grate', undefined], ['Eel trap of woven willow', undefined], ['a crooked willow', 'willow'], ['the hollow oak', 'oak'], ['a gray wolfhound', 'wolfhound'], ['a cat asleep by the fire', 'cat'], ['Crow circling overhead', undefined], ['a horse blanket', undefined], ['a bear trap', undefined], ['a straw bed', 'straw-bed'], ["the miller's bed", 'bed'], ['a honeybee', 'bees']]) assert.equal(P.pieceOf({ name: n })?.pic, pic, n); assert.equal(P.pieceOf({ name: 'a heap of builders\' stones' }).pic, 'rock-pile'); assert.equal(mk('a', 'road').pieces.length, 0);
});

test('a door leads where its name says, and a room furnishes itself once', () => {
  for (const [n, to] of [['A forge with its door propped open, sparks inside', 'forge'], ['the inn door', 'tavern'], ['A path past the inn', null], ['back to The Inn', null], ['steps up to the round tower', 'tower'], ['the open door of a crooked cottage', 'cottage']]) assert.equal(R.landOf(n), to, n);
  for (const art of ['cottage', 'tavern', 'shop', 'tower', 'hall', 'cave', 'mine']) {
    assert(R.LANDS[art]); const place = { id: 'x' + art, name: art, art, look: '', things: [{ id: 't', name: 'a tin cup' }], people: [], exits: [{ id: 'q', name: 'back to The Lane' }, { id: 'z', name: 'a low door', blocked: 'It is locked' }] }, w = { party: [], hero: {}, sky: 'night' };
    const a = P.arrange(place, w), n = a.pieces.length, b = P.arrange(JSON.parse(JSON.stringify(place)), w); assert.equal(a.room, 'room-' + art); assert(n >= 5, art + n); assert.deepEqual(a.pieces, b.pieces); assert.equal(a.pieces.filter(p => /^way-/.test(p.id)).length, 2);
    for (const p of a.pieces) assert(Number.isFinite(p.x) && Number.isFinite(p.y) && p.x > 60 && p.x < 1860, art + p.pic);
  }
});

test('every picture the game can ask for is there', () => { const missing = P.everyPiece().filter(p => !existsSync(new URL(`../games/mathemagics/${p}.webp`, import.meta.url))); assert.deepEqual(missing, []); });

test('strangers look like who they are, and never share a name', () => {
  const look = (name, core, looks) => P.lookOf(R.newPerson({ name, core, looks }, name));
  for (const [n, c, l] of [['Hobb Ferrin', 'The village smith, big-handed and sour. He talks in clipped phrases.', 'blacksmith'], ['Pell', 'A ferry-girl of about sixteen. She speaks in short sentences.', 'child-girl'], ['Pip', 'A thin, quick boy of about twelve who fishes from the bank.', 'child-boy'], ['Tobin the ferryman', 'A quiet, big-handed man. He wants his son to eat.', 'fisherman'], ['Mara Hollis', 'A sharp-tongued egg seller, widow. She wants the crossing to be fair.', 'baker-woman'], ['the river troll', 'Lonely. He counts the boats.', 'troll'], ['King Aldric', 'He is afraid.', 'king'], ['Brannoch the woodcutter', 'Blunt and loud. His deepest want is to keep the mill running.', 'farmer']]) assert.equal(look(n, c), l, n);
  assert.equal(look('Wren', 'She sings.', 'bard'), 'bard'); assert.equal(P.foePic('the brown bear'), 'bear'); assert.equal(P.foePic('a masked robber'), 'robber'); assert.equal(P.foePic('the shadow'), null);
  const a = P.lookOf(R.newPerson({ name: 'Ann', core: 'She waits.' }, 'a'), new Set()), b = P.lookOf(R.newPerson({ name: 'Ann', core: 'She waits.' }, 'a'), new Set([a])); assert.notEqual(a, b);
  const raw = { name: 'Mill', look: 'x', trouble: 'Pell hides the key from Hobb.', people: [{ name: 'Pell', core: 'A clerk. Pell counts. He is afraid.' }, { name: 'Ida Moss', core: 'She waits for Pell.' }], things: [], exits: [] };
  const p = R.checkPlace(raw, R.rollPlace('wood', { facts: [], threads: [] }), 'q', null, ['Pell', 'Hobb Tarrant']); assert.notEqual(p.people[0].name, 'Pell'); assert(!/Pell/.test(JSON.stringify([p.people, p.trouble]))); assert(p.trouble.includes('Hobb')); assert.equal(p.people[1].name, 'Ida Moss');
});

test('going on does not mean going back', () => {
  const names = { up: 'The Kitchen', gap: 'The Cell', out: 'somewhere new' }, exits = [{ id: 'gap', name: 'the gap up into the cell', blocked: 'A block' }, { id: 'up', name: 'a grate with firelight above it', blocked: '' }, { id: 'out', name: 'the gray light at the end', blocked: 'A rusted grille' }];
  const go = (t, pick = 'up') => R.wayMeant(t, exits, exits.find(e => e.id === pick), 'up', id => names[id], ['up', 'gap']).id;
  for (const t of ['Go towards the light with hobb and pell', 'No no no, we just came from there, I mean continue down the drain', 'keep going', 'Walk on', 'head for the gray light']) assert.equal(go(t), 'out', t);
  for (const t of ['Go back', 'climb up out of here', 'return to marga', 'Go to the kitchen', 'go through the grate']) assert.equal(go(t), 'up', t);
  assert.equal(go('go on', 'out'), 'out'); assert.equal(R.wayMeant('keep going', exits, exits[1], 'elsewhere', id => names[id]).id, 'up');
});

test('a page does not start by saying the last one again', () => {
  const said = 'The three of you wade along the drain, the water pulling at your shins. Mab stays close to the wall.', next = `${said} "Hush," she says. The grille creaks.`;
  const u = R.unrepeat(said); let out = ''; for (const c of next.match(/.{1,7}/gs)) out += u.feed(c); out += u.rest(); assert.equal(out, '"Hush," she says. The grille creaks.'); assert.equal(R.withoutRepeats(said, next), out);
  assert.equal(R.withoutRepeats(said, said), said); const v = R.unrepeat(''); assert.equal(v.feed('A new page.'), 'A new page.');
  const rd = R.reader(false); rd.feed('Pell grins.\n\nQ3 and Q4 stay open. The lantern waits.\n===\n{}'); assert.equal(rd.finish().story.replace(/\s+/g, ' '), 'Pell grins. The lantern waits.');
});

test('every kind of energy asks a true question', () => {
  const rnd = n => () => (n = (n * 48271) % 2147483647) / 2147483647, place = { things: [{ id: 't', name: 'a wooden crate', mass: 12, height: 0 }, { id: 'w', name: 'the stone wall', mass: 500 }, { id: 'k', name: 'a gray cat', mass: 4, height: 3 }], exits: [] };
  const what = { slick: 'the crate', grip: 'the crate', shape: 'the stone wall', fall: 'the cat', spring: 'the bow', melt: 'the ice', freeze: 'the water', push: 'the crate', lift: 'the crate' };
  for (const form of Object.keys(R.FORMS)) { const asked = new Set();
    for (let n = 1; n < 60; n++) { const w = { items: [], gems: [], book: [], laws: [], strain: 0, health: 100 }, s = R.spellOf({ form, thing: what[form] || form, stuff: 'other', speed: 2, height: 1, change: 5, mass: 0.01 }, place, w), st = Q.stepsOf(s, { known: n > 5, seen: [], text: form, rand: rnd(n * 7919) });
      assert(st.length >= 1 && st.length <= 5, form); assert(s.energy > 0, form); assert(Q.inWords(s), form); asked.add(st.at(-1).key);
      for (const q of st) { assert(Number.isFinite(q.answer) && q.answer !== 0, `${form} ${q.key}`); assert(q.facts.length && q.ask && q.unit && q.found, form); assert.equal(Q.judge(q, q.answer), 'true'); assert(!/undefined|NaN/.test(JSON.stringify(Q.askOf(st, 0, 1))), form); }
      const own = { light: s.a * s.b, dark: s.a * s.b, sound: s.a * s.b, hush: s.a * s.b, spark: s.a * s.b, melt: s.a * 334, freeze: s.a * 334, spring: 0.5 * s.a * s.b ** 2, slick: 0.4 * 120 * s.b, grip: 0.4 * 120 * s.b, wind: 0.5 * s.mass * s.b ** 2, shape: s.mass * 10 * s.b, fall: s.mass * 10 * s.height }[form]; if (own) assert(Math.abs(own - s.energy) / s.energy < 0.01, `${form} ${own} ${s.energy}`);
      if (!['fall', 'lift', 'heat', 'cool', 'stop'].includes(form)) assert(s.energy <= 45.01, `${form} ${s.energy}`); }
    if (!['fall', 'stop'].includes(form)) assert(asked.size > 1, form); }
});

test('said in joules, watts and seconds, it is taken at its word', () => {
  const ask = (text, form = 'light', known = true) => { const s = R.spellOf({ form, thing: 'light' }, { things: [], exits: [] }, { items: [], gems: [] }), st = Q.stepsOf(s, { known, seen: [], text }); return { s, q: st.at(-1) }; };
  assert.deepEqual(Q.unitsIn('20 joules at 40 watts for half a second, 2,000 volts, 3 m/s'), { J: 20, W: 40, s: 0.5, v: 3, m: undefined, V: 2000, g: undefined });
  for (let i = 0; i < 30; i++) { const { s, q } = ask('create light in your hand, 20 joules worth as a blinding white glare'); assert.equal(s.energy, 20); assert(s.a >= 20, `${s.a} watts`); assert(!/joule/.test(q.unit)); }
  assert.equal(ask('40 watts for half a second').s.energy, 20); assert.equal(ask('40 watts for half a second').q.answer, 20); assert(ask('a soft glow to see by').s.a <= 10);
  const p = R.spellOf({ form: 'push', thing: 'the crate' }, { things: [{ name: 'the crate', mass: 12, weighed: true }], exits: [] }, { items: [], gems: [] }), st = Q.stepsOf(p, { known: true, seen: [], text: 'push it with 24 joules', rand: () => 0.9 }); assert.equal(p.energy, 24); assert.equal(st[0].answer, 2);
  assert.equal(R.reachOf({ form: 'light', thing: 'a white light', reach: 'far' }, 'x', { items: [], gems: [] }, { things: [], exits: [] }, []), true);
});

test('hands can lift what hands can lift', () => {
  const place = { things: [], exits: [{ id: 'out', name: 'the gray light at the end', blocked: 'A rusted grille of 8 kg hangs from one good hinge.' }, { id: 'wood', name: 'a dark path', blocked: 'A fallen oak trunk, about 900 kilograms, lies across the path' }, { id: 'yard', name: 'the scullery door', blocked: 'Locked.', key: 'k' }] }, two = [{ name: 'A' }, { name: 'B' }];
  assert.equal(R.strengthOf(two), 115); assert.equal(R.strengthOf([{ name: 'A', state: 'out' }, { looks: 'child-boy' }]), 40);
  assert.equal(R.handsOn('Lift the rusted grille together', place).x.id, 'out'); assert.equal(R.handsOn('Push the trunk aside', place).kg, 900); assert(R.slides('push the table') && !R.slides('lift the table')); assert.equal(R.handsOn('lift the iron bar', { exits: [{ id: 'd', name: 'the oak door', blocked: 'An iron bar of 6 kg rests on the far side of the door.' }] }), null); for (const t of ['Lift the grille with magic', 'look at the grille', 'pull the door open', 'push 8 kg of grille with 40 joules']) assert.equal(R.handsOn(t, place), null, t);
  const w = { items: [], gems: [] }, s = R.spellOf({ form: 'lift', thing: 'the rusted grille', height: 1, reach: 'far' }, place, w); assert.equal(s.mass, 8); assert.equal(s.exit, 'out'); assert.equal(R.reachOf({ form: 'lift', thing: 'the rusted grille', reach: 'far' }, 'lift the grille', w, place, []), true);
  const rd = R.reader(false); rd.feed('Boots thud on stone.\n\n<reasoning_effort>8</reasoning_effort>\n===\n{}'); assert.equal(rd.finish().story, 'Boots thud on stone.');
});

test('the map grows when the story makes a way', () => {
  const rows = M.rowsFrom([{ id: 'den', name: 'The Den', visited: true, look: '', things: [], people: [], exits: [{ id: 'river', name: 'the light', blocked: 'A grille' }] }, { id: 'river', name: 'The River', look: '', things: [], people: [], exits: [] }]), m = M.makeMap(rows); m.own({ place: 'den', party: [] });
  const again = m.addWay('den', { name: 'the hole Mab dug', to: 'river' }); assert.equal(again.id, 'river'); assert.equal(again.blocked, ''); assert.equal(again.name, 'the hole Mab dug'); assert.equal(m.scene('den').exits.length, 1); assert.equal(m.scene('river').exits[0].blocked, '');
  const fresh = m.addWay('den', { name: 'a crack behind the shelf', land: 'cave', inside: true }); assert.equal(fresh.id, 'in-den-w1'); assert.equal(m.scene('den').exits.length, 2); assert.equal(m.changes().paths.length, 2); for (let i = 2; i <= 8; i++) assert(m.addWay('den', { name: `way ${i}` })); assert.equal(m.addWay('den', { name: 'one too many' }), null);
});

/* ── The map follows the story, 2026-12-25 ──────────────────── */
test('a place keeps the name the story gave it until it is drawn', () => {
  const m = M.makeMap(M.rowsFrom([{ id: 'out-bank', name: 'The Bank', visited: true, look: '', things: [], people: [], exits: [] }])); m.own({ place: 'out-bank', party: [] });
  const x = m.addWay('out-bank', { name: 'the road up to the fort', land: 'fort', as: 'The Fort Gate' }); assert.equal(x.as, 'The Fort Gate'); x.spot = { x: 4 }; assert.equal(x.as, 'The Fort Gate'); assert.equal(m.called('the bank').id, 'out-bank'); assert.equal(m.called('the fort'), undefined);
  assert.equal(R.landOf('The Fort Gate'), 'fort'); assert.equal(R.landOf('the road up to the fort'), null);
});
test('someone the page shows by name is noticed, and nobody else is', () => {
  const page = 'Anselm swings down from his horse. "Fine," he says. Nobody speaks. Smoke lifts from the camp. The Captain looks at Anselm and Berrit nods.';
  assert.deepEqual(R.strangers(page, 'You see Berrit there.', ['Berrit Vole']).map(p => p.name), []);
  assert.deepEqual(R.strangers(page + ' Anselm shrugs.', '', ['Berrit Vole']).map(p => p.name), ['Anselm']);
  assert.deepEqual(R.strangers('Gate looks shut. "Osric nods," she says.', '', []), []);
});
test('names are cut between words, not in the middle of a phrase', () => {
  assert.equal(R.clip('A muddy path climbs toward a small village, with smoke from the chimneys', 60), 'A muddy path climbs toward a small village, with smoke'); assert.equal(R.clip('the gate', 60), 'the gate');
});
test('people can be told to stay, learn a name, and things can be found', () => {
  const who = (id, name) => ({ ...R.newPerson({ name, core: 'x' }, id), with: true }), w = world(), p = { ...place(), people: [who('a', 'Osric'), who('b', 'the young rider')] };
  const news = R.applyChanges(w, p, p.people, { stay: ['a'], people: [{ id: 'b', name: 'Lute' }], move: [{ name: 'a sealed letter', to: 'hero', from: 'found', mass: 0.02 }, { name: 'a red gem', to: 'hero', from: 'found', held: 'full' }, { name: 'a crown', to: 'hero' }] });
  assert.deepEqual(p.people.map(q => [q.name, q.with]), [['Osric', false], ['Lute', true]]); assert.deepEqual(w.items.map(i => i.name), ['a sealed letter']); assert.equal(w.gems.length, 1); assert.equal(w.gems[0].held, w.gems[0].cap); assert(news.some(n => /stays behind/.test(n)));
});
test('setting out is told from talking', () => {
  for (const t of ['Lead the riders along the road towards the fort', 'walk around the oak', 'We ride at once']) assert(R.setsOut(t), t); for (const t of ['Ask her name', 'Inspect the gems']) assert(!R.setsOut(t), t);
});
test('a fort, a field and a camp can be drawn', () => { for (const art of ['fort', 'field', 'camp']) { const s = P.arrange({ id: `out-${art}`, name: art, art, look: '', things: [], people: [], exits: [] }, world({ sky: 'night', hero: { who: 'boy' } })); assert(s.ground); } });

/* ── Gems give what is in them, 2026-12-25 ──────────────────── */
const three = () => world({ gems: [{ name: 'a green gem', cap: 100, held: 90 }, { name: 'a pale green gem', cap: 100, held: 80 }, { name: 'a red gem', cap: 200, held: 200 }], laws: ['gem', 'heart'] });
test('a gem named as the source gives its own energy and never bursts', () => {
  const w = three(), s = { form: 'push', thing: 'oil', energy: 45, from: 'the green gem, the pale green gem and the red gem', to: 'the oil' };
  assert.equal(R.gemsMeant(w, s.from).length, 3); assert.deepEqual(R.gemsMeant(w, 'the pale green gem').map(g => g.name), ['a pale green gem']); assert.equal(R.gemsMeant(w, 'all the energy in the gems').length, 3); assert.equal(R.gemsMeant(w, 'my gems').length, 3);
  for (const t of ['the fire', '', 'the river', 'the gem in the statue', 'the stone wall']) assert.equal(R.gemsMeant(w, t).length, 0, t);
  const v = R.weigh(w, s); assert.equal(v.via, 'gem'); assert.equal(v.force, null); R.cast(w, s, 'true', place()); assert.equal(R.heldIn(w.gems), 325); assert.equal(w.strain, 0);
});
test('several gems share what one cannot give, and the red one is used when it is named', () => {
  const w = three(), s = { form: 'push', thing: 'oil', energy: 370, from: 'the gems' }, v = R.weigh(w, s); assert.equal(v.gem.many, true); assert.equal(v.gem.held, 370); R.cast(w, s, 'true', place()); assert.deepEqual(w.gems.map(g => g.held), [0, 0, 0]);
  const x = three(); R.cast(x, { form: 'push', thing: 'oil', energy: 50, from: 'the red gem' }, 'true', place()); assert.deepEqual(x.gems.map(g => g.held), [90, 80, 150]);
  const y = three(); R.cast(y, { form: 'stop', thing: 'cart', energy: 15, to: 'the pale green gem' }, 'true', place()); assert.equal(y.gems[1].held, 95);
  assert.equal(R.forced(w, { form: 'push', energy: 30, from: '' }), null);      // empty gems run dry, they do not burst
});
test('only a gem with no room can be forced, and the one offered is the one that breaks', () => {
  const w = three(), s = { form: 'cool', thing: 'fire', energy: 60, to: 'the river' }; assert.equal(R.forced(w, s).name, 'a pale green gem'); assert.deepEqual(R.weigh(w, s).force, { name: 'a pale green gem', room: 20 });
});
test('the storyteller thinking aloud never reaches the page', () => {
  const r = R.reader(false), page = 'The gems are not red. You are holding two, and the wording says three. The verdict below follows the facts as given.\n\nThe oil slides back. You breathe.\n===\n{}'; let shown = ''; for (let i = 0; i < page.length; i += 7) shown += r.feed(page.slice(i, i + 7)); const f = r.finish();
  assert.equal((shown + f.rest).trim(), 'The oil slides back. You breathe.'); assert.equal(f.story, 'The oil slides back. You breathe.');
});

test('a page cannot break a gem the rules left whole', () => {
  const made = 'Then the red gem goes hot against your ribs, and something inside it gives a sharp, wrong snap. The grain is safe.';
  const run = (mayBreak, size) => { const r = R.reader(false, mayBreak); let shown = ''; for (let i = 0; i < made.length; i += size) shown += r.feed(made.slice(i, i + size)); const end = r.finish(); return { shown: shown + end.rest, story: end.story }; };
  for (const size of [1, 7, 500]) { const o = run(false, size); assert.equal(o.shown.trim(), 'The grain is safe.'); assert.equal(o.story, 'The grain is safe.'); }
  assert.match(run(true, 7).shown, /wrong snap/);
  assert.equal(R.gemsWhole('"Gems split if pushed too hard," she warns.'), '"Gems split if pushed too hard," she warns.');
});

test('giving orders is not a spell', () => {
  const said = 'Shout orders as if you are veck. Command the men to put the fire out and load the grain into wagons';
  for (const [form, thing] of [['push', 'the burning oil on the walkway'], ['cool', 'the fire'], ['dark', 'the fire']]) assert.equal(R.asksMagic(said, form, thing), false);
  assert.ok(R.asksMagic('Use magic to make his voice', 'sound', 'voice'));
  assert.ok(R.asksMagic('Push the burning oil away from the grain', 'push', 'the burning oil'));
  assert.ok(R.asksMagic('make the grille weigh nothing', 'lift', 'the rusted grille'));
  assert.ok(R.asksMagic('quietly use a sine wave to put out the lantern', 'cool', 'the lantern'));
  assert.equal(R.asksMagic('tell Tomas to load the sacks', 'lift', 'the sacks of grain'), false);
});

test('old motion stops and the account of a place is renewed', () => {
  const p = { things: [{ name: 'the gate bolt', now: 'grinding back', speed: 0.2 }, { name: 'a brazier', now: 'lit' }], exits: [], people: [], trouble: 'old' };
  R.applyChanges(world(), p, [], { doing: 'The sergeant doubts the voice.' }, null);
  assert.equal(p.things[0].now, undefined); assert.equal(p.things[0].speed, 0); assert.equal(p.things[1].now, 'lit'); assert.equal(p.trouble, 'The sergeant doubts the voice.');
  p.things[0].now = 'swinging'; R.applyChanges(world(), p, [], { things: [{ name: 'the gate bolt', now: 'still swinging' }] }, null);
  assert.equal(p.things[0].now, 'still swinging');
});

test('a bag of cut stones is gems, and stray lists stay off the page', () => {
  const w = world(), p = { things: [], exits: [], people: [] };
  R.applyChanges(w, p, [], { move: [{ name: 'the cloth bag of cut stones', to: 'hero', from: 'found' }] }, null);
  assert.equal(w.gems.length, 3); assert.equal(R.heldIn(w.gems), 1000); assert.equal(w.items.length, 0);
  const r = R.reader(false); r.feed('The torch dies.\n\nPEOPLE HERE: Ivo, Tomas.'); assert.equal(r.finish().story, 'The torch dies.');
});

test('enchanting: pays once, lasts, and each order gives more', async () => {
  const E = await import('../server/mathemagics-enchant.js');
  const w = { gems: [{ id: 'g', name: 'a green gem', cap: 100, held: 80 }], items: [{ id: 's', name: 'a short sword', weapon: 1 }, { id: 'c', name: 'a wool coat' }] };
  assert.equal(E.enchantOf(w, 'I open the door'), null);
  assert.equal(E.enchantOf(w, 'enchant the moon').missing, true);
  assert.equal(E.enchantOf(w, 'enchant my sword with a cubed equation').order, 3);
  for (const order of [1, 2, 3]) for (const s of E.enchantSteps(order, 'x')) { const [, a, b, c] = s.eq.match(/(\d+)x[²³]? \+ (\d+) = (\d+)/).map(Number); assert.equal(a * s.answer ** order + b, c); }
  assert.equal(E.pay(w, 2, 's'), 'gems'); assert.equal(w.gems[0].held, 60);
  E.finish(w, { id: 's', order: 2 }); assert.equal(w.items[0].weapon, 3);
  E.finish(w, { id: 'c', order: 3 }); assert.equal(E.softened(w, 20), 17);
  for (let i = 0; i < 40; i++) E.finish(w, { id: 's', order: 3 });
  assert.equal(w.items[0].weapon, 123); assert(E.softened({ items: [{ armor: 5000 }] }, 100) >= 0);
  E.finish(w, { id: 'g', gem: true, order: 1 }); assert.equal(w.gems[0].cap, 110);
  for (let i = 0; i < 40; i++) E.finish(w, { id: 'g', gem: true, order: 3 });
  assert(w.gems[0].cap > 3900000);      // forty cubed enchantments, compounding
  const again = E.enchantOf(w, 'Enchant it again'); assert.equal(again.thing.id, 'g'); assert.equal(again.order, 3);
  assert.equal(E.pay({ gems: [] }, 3), false);
});

test('filling a gem: the rules move the energy, only from something that is there', async () => {
  const F = await import('../server/mathemagics-fill.js');
  const w = { gems: [{ id: 'g', name: 'a green gem', cap: 21210, held: 1.75 }, { id: 'r', name: 'a red gem', cap: 200, held: 0 }] };
  const near = 'A black iron stove squats against the wall.';
  assert.equal(F.fillOf(w, 'open the door', near), null);
  assert.equal(F.fillOf(w, 'fill the bucket', near), null);
  assert.equal(F.fillOf(w, 'extract energy to fill the green gem', 'A bare room.').none, true);
  assert.equal(F.fillOf(w, 'fill the green gem from the river', near), null);
  const job = F.fillOf(w, 'Walk up to the fire and extract energy to fill the green gem', near + ' The fire is lit.');
  assert.deepEqual(job.gems.map(g => g.id), ['g']);
  const made = F.fillSteps(job.gems, job.source); assert.equal(made.steps[0].answer, 21208.25); assert(made.take === 21208.25 && made.drop > 0);
  F.pour(w, { ids: ['g'], take: made.take, drop: made.drop, source: job.source.name }); assert.equal(w.gems[0].held, 21210); assert.equal(w.gems[1].held, 0);
  const all = F.fillOf(w, 'fill all my gems from the stove', near); assert.equal(F.roomIn(all.gems), 200);
});

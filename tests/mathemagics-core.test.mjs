import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';

const world = o => ({ health: 100, strain: 0, coins: 0, items: [], gems: [], book: [], party: [], facts: [], threads: [], laws: [], promises: [], away: [], been: [], tries: 0, missed: 0, goal: '', ...o });
const place = () => ({ things: [{ name: 'an iron bar', mass: 6, height: 1, speed: 0, fragile: 1 }, { name: 'a glass jar', mass: 1, height: 1, speed: 0, fragile: 9 }, { name: 'an arrow', mass: 0.05, height: 1, speed: 40, fragile: 2 }], exits: [{ id: 'x', name: 'the gate', blocked: 'locked' }], people: [] });

test('energy uses the real thing in the room, not what the AI said it weighs', () => {
  assert.equal(R.spellOf({ form: 'lift', thing: 'iron bar', mass: 900, height: 0.5 }, place()).energy, 30);
  assert.equal(R.spellOf({ form: 'stop', thing: 'arrow', speed: 3 }, place()).energy, 40);
  assert.equal(R.spellOf({ form: 'summon', thing: 'dragon' }, place()), null);
});
test('close counts, and 9.8 is as good as 10', () => {
  const s = { energy: 30 };
  assert.deepEqual([30, 29.4, 27, 20, 'x'].map(a => R.judgeAnswer(s, a)), ['true', 'true', 'close', 'wrong', 'wrong']);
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

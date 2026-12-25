import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';

const world = o => ({ health: 100, strain: 0, coins: 0, items: [], gems: [], book: [], party: [], facts: [], threads: [], ...o });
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

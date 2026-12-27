import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';
import * as Q from '../server/mathemagics-sums.js';

const world = () => ({ laws: ['gem'], strain: 0, book: [], items: [], gems: [{ id: 'd', name: 'the drinking gem', cap: 3e13, held: 2e13 }] });
const bolt = text => { const w = world(), s = R.spellOf({ form: R.asLightning('spark', text), thing: 'the dead tree' }, { things: [], exits: [] }, w); R.saidGem(w, s, text); return { w, s, steps: Q.stepsOf(s, { limit: R.capacity(w, s), known: true, seen: [], text }) }; };

test('lightning is a true bolt, not a spark', () => {
  assert.equal(R.asLightning('spark', 'call lightning down on the tree'), 'lightning');
  assert.equal(R.asLightning('push', 'move lightning fast'), 'push');
  assert.equal(R.asLightning('spark', 'zap him'), 'spark');
});
test('a bolt is paid for from the named gem, with sums that come out', () => {
  for (let i = 0; i < 200; i++) {
    const { w, s, steps } = bolt('strike the dead tree with lightning from the drinking gem');
    assert.ok(s.energy >= 1e8 && s.energy <= 1e10, String(s.energy));
    assert.equal(Q.judge(steps.at(-1), steps.at(-1).answer), 'true');
    assert.equal(R.weigh(w, s).via, 'gem');
    R.cast(w, s, 'true', { things: [] });
    assert.ok(w.gems[0].held < 2e13 && w.strain === 0);
  }
});
test('the reader may say how big, in words', () => {
  assert.equal(Q.unitsIn('a billion joule lightning bolt').J, 1e9);
  assert.equal(Q.unitsIn('5 billion joules of lightning').J, 5e9);
  assert.equal(Q.unitsIn('200 million volts').V, 2e8);
  assert.equal(bolt('throw 3 billion joules of lightning at it').s.energy, 3e9);
});

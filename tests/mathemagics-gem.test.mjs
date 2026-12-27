import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';

const bag = () => ({ laws: ['gem'], strain: 0, book: [], gems: [{ id: 'a', name: 'an amber gem', cap: 325, held: 100 }, { id: 'b', name: 'the drinking gem', cap: 500, held: 300 }] });

test('the gem the hero names is the one that is used', () => {
  for (const from of ['', 'me', 'the gem', 'drinking gem']) {
    const w = bag(), s = R.saidGem(w, { form: 'lift', flow: 'give', from, energy: 2 }, 'levitate a pebble using the drinking gem');
    assert.equal(R.route(w, s).gem.id, 'b');
  }
});
test('a gem that is the thing being moved is not the one spent', () => {
  const w = bag(), s = R.saidGem(w, { form: 'lift', flow: 'give', id: 'a', from: '', energy: 2 }, 'lift the amber gem with the drinking gem');
  assert.equal(R.route(w, s).gem.id, 'b');
});
test('if the named gem cannot do it, the reader is told', () => {
  const w = bag(), s = R.saidGem(w, { form: 'lift', flow: 'give', from: '', energy: 50 }, 'use the drinking gem');
  w.gems[1].held = 0;
  assert.match(R.weigh(w, s).swapped, /drinking gem cannot do this/);
});
test('what is called a gem is one', () => {
  assert.ok(R.isGemName('the drinking gem'));
  assert.ok(!R.isGemName('a gem pouch')); assert.ok(!R.isGemName('flat stone'));
});

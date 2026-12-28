import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';
import * as T from '../server/mathemagics-practice.js';

const w = () => ({ laws: ['gem'], strain: 0, book: [], gems: [{ id: 'd', name: 'the drinking gem', cap: 3e13, held: 2e13 }] });
test('a whole building can be melted, and the heat taken back', () => {
  const me = w(), v = T.worksOf(me, 'Melt the prison into a pile of lava with heat from the drinking gem, then recover the heat into the same gem once the prison is a mass of molten rock and iron');
  assert.equal(v.spell.energy, 2.8e11); assert.ok(v.spell.recover);
  const out = R.cast(me, v.spell, 'true', { things: [] }); assert.ok(out.worked); assert.equal(me.gems[0].held, 2e13);
});
test('"make it truly melt" means the thing just tried', () => {
  assert.equal(T.worksOf(w(), 'Add more heat so that it truly melts', ['Melt the prison into lava']).what, 'Melting the prison');
});
test('talk, threats and candle wax are left alone', () => {
  for (const t of ['Bellow that I am going to melt the very stones of this place', 'could I melt the tower?', 'melt the wax on the door', 'melt some snow']) assert.equal(T.worksOf(w(), t), null, t);
});

test('"mathemagically", even misspelled, is asking for magic', () => {
  for (const t of ['Gently move her out mathemagically', 'move her out mahemagically']) assert.ok(R.asksMagic(t, 'lift', 'Agnes'), t);
});

test('great heat on a person is not played down', () => {
  const folk = [{ name: 'Lucan Sallow' }];
  assert.match(R.onBody({ form: 'heat', thing: 'Lucan Sallow', change: 205 }, folk), /dies/);
  assert.equal(R.onBody({ form: 'heat', thing: 'Lucan Sallow', change: 10 }, folk), '');
  assert.equal(R.onBody({ form: 'heat', thing: 'the door', change: 205 }, folk), '');
});

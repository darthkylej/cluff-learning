import test from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../server/mathemagics-core.js';
import * as Q from '../server/mathemagics-sums.js';

const said = 'Use mathemagic to catapult all of you into the air flying with incredible speed to land right next to crale. Then absorb the kinetic energy of the flying group so they land softly';
test('"all of you" is the company, not every joule', () => {
  assert.equal(R.wantsAll(said), false);
  for (const t of ['pour all the energy in the gem into it', 'use everything', 'empty the drinking gem', 'all of its joules', 'use all of my gems']) assert.ok(R.wantsAll(t), t);
});
test('the company is thrown, sums come out, and a soft landing gives the energy back', () => {
  const w = { laws: ['gem'], strain: 0, book: [], items: [], party: [{ id: 'a' }, { id: 'b' }, { id: 'c' }], gems: [{ id: 'd', name: 'the drinking gem', cap: 3e13, held: 2e13 }] };
  const v = R.asFlight({ form: 'lift', thing: 'Denny', speed: 0 }, said), s = R.asCompany(R.spellOf(v, { things: [], exits: [] }, w), w, said);
  assert.equal(s.form, 'push'); assert.equal(s.mass, 260); assert.equal(s.thing, 'the four of you');
  const steps = Q.stepsOf(s, { known: true, seen: [], limit: 2e13, text: said });
  assert.ok(s.energy > 1000 && s.energy < 1e7, String(s.energy)); assert.equal(Q.judge(steps.at(-1), steps.at(-1).answer), 'true');
  const out = R.cast(w, s, 'true', { things: [] }); assert.ok(out.worked); assert.equal(w.gems[0].held, 2e13);
});
test('flying off somewhere and landing is setting out', () => {
  for (const t of ['fly up and east to his master', 'Change course and fly the three of you towards wick', 'Land gently right outside the building', 'catapult us to crale']) assert.ok(R.setsOut(t), t);
});
test('sending others off is not leaving', () => {
  for (const t of ['Release all the prisoners, send everyone out of the prison', 'send Denny home', 'free them and send them away']) assert.ok(R.sendsOthers(t), t);
  for (const t of ["let's go to the mill", 'send everyone out and then go to the cart', 'Command everyone to ride to the merchants yard', 'go into the prison', 'unlock the door and walk through']) assert.ok(!R.sendsOthers(t), t);
});

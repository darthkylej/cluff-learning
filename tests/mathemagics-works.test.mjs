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

test('"incinerate" leaves nothing, whatever change the storyteller chose', () => {
  const v = R.asAsh({ form: 'heat' }, 'Incinerate sallow mathemagically as well as the ledger');
  const s = R.ashSpell({ form: 'heat', thing: 'Lucan Sallow', mass: 70, c: 1300, change: 10, energy: 1 }, v, 'Incinerate sallow as well as the ledger');
  assert.equal(s.change, 1200); assert.match(s.vast, /ledger/);
  assert.equal(R.asAsh({ form: 'heat' }, 'warm the ledger').ash, undefined);
});

test('flying named friends takes all of them, not one', () => {
  const here = [{ name: 'Pell' }, { name: 'Ivo Brand' }, { name: 'Wick' }, { name: 'Hamo', with: true }], text = 'Use magic to fly pell ivo and wick and yourself to confront the king';
  const v = R.asFlight({ form: 'lift' }, text);
  const s = R.asCompany({ form: v.form, speed: v.speed, mass: 30, thing: 'Wick' }, { party: [] }, text, here);
  assert.equal(s.mass, 260); assert.ok(s.soft); assert.equal(here[3].with, false); assert.equal(here[2].with, true);
});

test('life poured into a field makes it grow', () => {
  const me = w(), v = T.worksOf(me, 'Put energy from the drinking gem into the field as chemical and life energy. As the gem once made a forest sick, make the field lush and prosperous');
  assert.equal(v.what, 'Growing the field'); assert.equal(v.spell.energy, 1.7e11); assert.ok(R.cast(me, v.spell, 'true', { things: [] }).worked); assert.equal(me.gems[0].held, 2e13 - 1.7e11);
  for (const t of ['Ask Tam how the crops grow', 'could my gem make the field grow?', 'walk to the field']) assert.equal(T.worksOf(w(), t), null, t);
});

test('a flight names where it lands', () => {
  const spots = [{ id: 'a', name: 'The Castle Yard' }, { id: 'b', name: "The King's Hall" }, { id: 'c', name: "The Yard of Veck's Fort" }, { id: 'd', name: "Veck's Office" }];
  assert.equal(R.flownTo('Fly with pell and ivo back to the castle, leaving everyone else behind', spots), 'b');
  assert.equal(R.flownTo('fly us to the fort', spots), 'c');
  assert.equal(R.flownTo('fly high into the clouds', spots), null);
});

test('"absorb the fires heat into the gem" fills it from a burning wood', async () => {
  const F = await import('../server/mathemagics-fill.js'), me = w(), woods = 'The Burning Charcoal Woods. Trees stand in ranks of fire.';
  const fill = F.fillOf(me, 'Absorb the fires heat into the drinking gem', woods); assert.ok(fill.source.wild);
  const made = F.fillSteps(fill.gems, fill.source); assert.equal(made.take, 1e13);
  assert.match(F.pour(me, { ids: ['d'], take: made.take, drop: made.drop, source: fill.source.name, wild: true }).note, /every flame dies/);
  assert.equal(F.fillOf(w(), 'Draw the heat into my drinking gem', 'A quiet lane.').none, true);
});

test('healing is healing, and an order to others moves only them', () => {
  const me = w(), v = T.healOf(me, 'Heal pell by infusing him with life energy just like we do with plants', [{ id: 'pell', name: 'Pell' }]);
  assert.equal(v.what, 'Healing Pell'); assert.equal(v.spell.energy, 2e6); assert.ok(R.cast(me, v.spell, 'true', { things: [] }).worked);
  assert.equal(T.healOf(w(), 'Ask Pell if he can heal', [{ id: 'pell', name: 'Pell' }]), null);
  assert.ok(R.sendsOthers('Tell pell and Ivo to each fly and find the 7. Bring them to the throne room in the castle. I will meet them there with dunmore and hobbs.'));
  assert.ok(!R.sendsOthers('Tell Pell to take us to the fort')); assert.ok(!R.sendsOthers('Tell the men to follow and then we ride north'));
});

test('sent away stays away until called, however the name is spelled', () => {
  const folk = [{ id: 'c', name: 'Clemence Pry' }, { id: 'p', name: 'Pell' }];
  for (const t of ['Thank clemence and send her away', 'thank clemmense and tell her to please keep out until called']) assert.deepEqual(R.sentAway(t, folk), ['c'], t);
  assert.deepEqual(R.sentAway('Send the guards out to keep everyone out except Ivo and pell', folk), []);
  assert.deepEqual(R.sentAway('Send pell and ivo to go fly and bring back the 7', folk), []);
  assert.deepEqual(R.calledBack('Call Clemence back in', folk), ['c']);
});

test('leaving people behind is taken from the hero\'s own words', () => {
  const folk = [{ id: 'p', name: 'Pell' }, { id: 'i', name: 'Ivo Brand' }];
  for (const t of ['Leave them all here practicing and go check on the forge', 'I will go alone', 'Everyone stay here']) assert.deepEqual(R.leavesBehind(t, folk), ['p', 'i'], t);
  assert.deepEqual(R.leavesBehind('Leave everyone here except Ivo', folk), ['p']);
  assert.deepEqual(R.leavesBehind('Tell Pell to stay here', folk), ['p']);
  for (const t of ['Wait for Pell to return', 'Send pell to go fly and fetch them', 'Fly back to the throne room with the swords', 'Leave the forge']) assert.deepEqual(R.leavesBehind(t, folk), [], t);
  assert.equal(R.invites('Count the swords'), false); assert.equal(R.invites('Come with me'), true);
});

test('going further in is not going back', () => {
  const throne = ['The Throne Room of the Castle'];
  assert.equal(R.staysInside('Burst into the room to investigate', throne), true);
  assert.equal(R.staysInside('Hurry to the top', throne), true);
  for (const t of ['Go back into the room', 'Walk into the throne room', 'Fly to the top']) assert.equal(R.staysInside(t, throne), false, t);
});

test('handing things out gives everyone their own', () => {
  const folk = [{ id: 'p', name: 'Pell', holds: [{ name: 'a violet gem', joules: 9 }] }, { id: 'h', name: 'Hanna Birk' }, { id: 'l', name: 'Less', holds: [{ name: 'twelve star-metal swords', mass: 12 }] }];
  const w = { items: [], gems: [{ name: 'a red gem', cap: 5, held: 0 }] };
  assert.equal(R.handOut(w, 'Pass out gems to everyone but Pell', folk).length, 2); assert.equal(folk[1].holds[0].joules, 200);
  assert.equal(R.handOut(w, 'Pass out the magical swords. Explain them.', folk).length, 3);
  assert.deepEqual(folk[1].holds.map(t => t.name), ['a small gem', 'a star-metal sword']); assert.equal(w.items[0].name, 'a star-metal sword'); assert.equal(folk[2].holds.length, 2);
  for (const t of ['Give them a speech', 'Give Hanna the ring', 'Ask if they want gems']) assert.deepEqual(R.handOut(w, t, folk), [], t);
});

test('an order to the company is an errand, and waiting brings them home', () => {
  assert.equal(R.sendsOut('Instruct all 11 companions to go out into the kingdom doing good'), true);
  for (const t of ['Send the guards out to keep everyone out', 'Tell everyone to practice', 'Go out']) assert.equal(R.sendsOut(t), false, t);
  assert.equal(R.awaitsThem('Wait for them to report'), true); assert.equal(R.awaitsThem('Wait here'), false);
});

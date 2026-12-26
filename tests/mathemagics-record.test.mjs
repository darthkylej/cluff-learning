import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../server/mathemagics-record.js';
import * as M from '../server/mathemagics-map.js';
import * as G from '../server/mathemagics-guard.js';
import * as R from '../server/mathemagics-core.js';
import * as D from '../server/mathemagics-director.js';

const book = (turn = 10) => K.makeRecord({}, turn, 5), saved = { entity: 'tom', meaning: 'He saved my life.', core: true, importance: 10, trust: 8, debt: 8 };
const trust = (r, id = 'tom', base = {}) => K.feelOf(base, r.linksOf(id), r.turn).trust;

test('trust is a sum: a life saved outweighs a fright, and the fright fades', () => {
  const r = book(); r.addFact({ statement: 'The hero saved Tom from the river.', links: [saved] }); r.addFact({ statement: 'The hero fed the family of Tom.', links: [{ entity: 'tom', meaning: 'He fed us.', core: true, importance: 9, trust: 7 }] });
  r.addFact({ statement: 'The hero set the barn roof on fire.', links: [{ entity: 'tom', meaning: 'That scared me.', importance: 6, trust: -5, fear: 5 }] });
  assert.equal(trust(r), 10); assert.equal(K.feelOf({}, r.linksOf('tom'), r.turn).fear, 5); r.turn += 18; assert.equal(K.feelOf({}, r.linksOf('tom'), r.turn).fear, 0); assert.equal(trust(r), 10);
  // One misread betrayal cannot turn a true friend. Several real ones can.
  r.addFact({ statement: 'The hero sold the map to the enemy.', links: [{ entity: 'tom', meaning: 'He betrayed me.', core: true, importance: 10, trust: -99 }] }); assert.equal(r.linksOf('tom').at(-1).trust, -10); assert.equal(trust(r), 5);
  r.addFact({ statement: 'The hero burned down the mill of Tom.', links: [{ entity: 'tom', meaning: 'He ruined me.', core: true, importance: 10, trust: -10 }] }); assert.equal(trust(r), -5);
});
test('an enemy is not won by one kind word', () => { const r = book(); r.addFact({ statement: 'The hero knocked Rook into the well.', links: [{ entity: 'rook', meaning: 'He will pay.', core: true, importance: 8, trust: -8 }] }); r.addFact({ statement: 'The hero said good morning to Rook.', links: [{ entity: 'rook', meaning: 'Polite, at least.', importance: 2, trust: 1 }] }); assert.equal(trust(r, 'rook'), -7); });
test('weighty memories are never pushed out by small ones', () => { const r = book(); r.addFact({ statement: 'The hero saved Tom from the river.', links: [saved] }); for (let i = 0; i < 30; i++) r.addFact({ statement: `Something number${String.fromCharCode(97 + i % 26)}${i} happened near the ${['gate', 'mill', 'well', 'barn', 'road'][i % 5]}${i}.`, links: [{ entity: 'tom', meaning: `Small thing ${i}.`, importance: 3 }] }); assert.equal(r.of('tom')[0].link.meaning, 'He saved my life.'); });
test('the same fact stays with one and fades for another', () => { const r = book(); r.addFact({ statement: 'The hero burned the cloaks of the riders.', links: [{ entity: 'rider', meaning: 'Never again.', core: true, importance: 8, fear: 6 }, { entity: 'baker', meaning: 'I heard about that.', importance: 2, fear: 1 }] }); r.turn += 9; assert.equal(r.of('rider').length, 1); assert.equal(r.of('baker').length, 0); });
test('a change is a new fact, and two versions never stand side by side', () => {
  const r = book(), a = r.addFact({ statement: 'The bridge is cracked down the middle.', type: 'condition', links: [{ entity: 'bridge', core: true }, { entity: 'mason', meaning: 'I warned them.', core: true, importance: 7 }] }), b = r.addFact({ statement: 'The bridge has fallen.', type: 'condition', replaces: a.id, links: [{ entity: 'bridge', core: true }] });
  assert.equal(r.facts.get(a.id).replaced_by_id, b.id); assert.deepEqual(r.of('bridge').map(x => x.fact.statement), ['The bridge has fallen.']); assert.equal(K.tellFact(r, r.of('mason')[0]), 'I warned them. [The bridge is cracked down the middle. (no longer so)]');
  assert.equal(b.check_again_turn, null); assert.equal(r.addFact({ statement: 'The leg of Tom is broken.', type: 'condition', checkIn: 10, links: [{ entity: 'tom' }] }).check_again_turn, 20); assert.equal(r.due(new Set(['tom', 'bridge'])).length, 0); r.turn = 20; assert.equal(r.due(new Set(['tom', 'bridge'])).length, 1); assert.equal(r.due(new Set(['bridge'])).length, 0);
});
test('secrets stay with the director', () => { const r = book(); r.addFact({ statement: 'Tom is the lost prince.', secret: true, links: [{ entity: 'tom', core: true }] }); assert.equal(r.of('tom').length, 0); assert.equal(r.of('tom', { hidden: true }).length, 1); });
test('everything in motion says what ends it, and does end', () => {
  const r = book(); assert.equal(r.start({ what: 'A fire is spreading', in: 2 }), null); const m = r.start({ what: 'A fire is spreading to the stable', ends_when: 'it is put out or the stable is gone', in: 2, where: 'yard' }); assert(m);
  assert.match(K.motionsNear(r, 'yard')[0].text, /in about 2 pages/); assert.equal(K.motionsNear(r, 'cell').length, 0); r.turn += 2; assert.match(K.motionsNear(r, 'cell')[0].text, /DUE NOW/); r.turn += 5; r.tidy(); assert.equal(r.running().length, 0);
});
test('what the record keeper reports is checked before it is written down', () => {
  const r = book(), old = r.addFact({ statement: 'The gate is shut.', type: 'condition', links: [{ entity: 'yard', core: true }] }), known = v => ['tom', 'hero', 'yard'].includes(v) ? v : null;
  K.report(r, { facts: [{ statement: 'The gate stands open for good.', type: 'condition', about: ['yard', 'nobody'], replaces: 'F1', feel: [{ who: 'ghost', meaning: 'x', importance: 9 }, { who: 'tom', meaning: 'At last.', importance: 400, trust: 3 }] }], motion: [{ what: 'no end' }] }, { known, place: 'yard', ids: { facts: [old.id], motions: [] } });
  assert.deepEqual([...r.links.values()].map(l => l.entity_id).sort(), ['tom', 'yard', 'yard']); assert.equal(r.linksOf('tom')[0].start_importance, 10); assert(!r.still(r.facts.get(old.id))); assert.equal(r.running().length, 0); assert.doesNotThrow(() => K.report(r, null, { known, place: 'yard' }));
});
test('a stranger is only joined to somebody it could truly be', () => {
  const p = { id: 'p', kind: 'person', name: 'a woman', description: 'A tired woman of forty.', status: 'provisional' }, o = x => ({ id: 'o', kind: 'person', name: 'Edda Varn', description: 'A sharp woman of forty-five, once a clerk.', health: 'ok', status: 'active', ...x }), ok = (other, more = {}) => K.mayMerge(more.p || p, other, { pages: [{ entity_ids: ['p', 'hero'] }], steps: 1, ...more }).ok;
  assert.equal(ok(o()), true); assert.equal(ok(o({ health: 'dead' })), false); assert.equal(ok(o({ description: 'A sharp woman of seventy.' })), false); assert.equal(ok(o({ name: 'Rook', description: 'A man of forty. He limps.' })), false); assert.equal(ok(o(), { steps: null }), false); assert.equal(ok(o(), { pages: [{ entity_ids: ['p', 'o'] }] }), false); assert.equal(ok(o(), { pages: [{ entity_ids: ['o', 'hero'] }] }), false); assert.equal(ok(o(), { p: { ...p, name: 'Hanna' } }), false);
  assert.equal(K.stepsBetween([{ a: 'a', b: 'b' }, { a: 'b', b: 'c' }], 'a', 'c'), 2); assert.equal(K.stepsBetween([], 'a', 'c'), null); assert.deepEqual(['A boy of about twelve', 'Fifty-two, broad', 'An old man', 'A smith'].map(K.ageOf), [12, 52, 70, 0]);
});
test('the outline is changed line by line and never grows past its size', () => {
  let { outline, refused } = K.edit([], Array.from({ length: 45 }, (_, i) => ({ op: 'add', part: 'timeline', text: `event ${i}` }))); assert.equal(outline.length, 40); assert.equal(refused, 5);
  ({ outline, refused } = K.edit(outline, [{ op: 'drop', n: 3 }, { op: 'change', n: 4, text: 'changed' }, { op: 'change', n: 999, text: 'x' }, { op: 'add', part: 'clues', text: 'a glove' }])); assert.equal(outline.length, 40); assert.equal(refused, 1); assert.equal(outline.find(l => l.n === 4).text, 'changed'); assert.equal(outline.at(-1).n, 41);
});
test('entities go to the table and come back the same', () => {
  const rows = M.rowsFrom([{ id: 'yard', name: 'The Yard', look: 'Mud.', art: 'fort', things: [{ name: 'a cart', mass: 90, height: 1 }], people: [{ id: 'tom', name: 'Tom', core: 'A miller.', feel: { trust: 2 } }], exits: [] }]), e = rows.things.map(t => M.toEntity(t, 7));
  assert.deepEqual(e.map(x => [x.kind, x.location_id, x.mass_kg, x.health, x.from_page]), [['thing', 'yard', 90, null, 7], ['person', 'yard', null, 'ok', 7]]); assert.equal(M.toEntity({ kind: 'place', ...rows.places[0] }).description, 'Mud.');
  const m = M.makeMap({ places: rows.places, things: rows.things, paths: [] }); m.rec = book(); m.rec.addFact({ statement: 'The hero saved Tom.', links: [saved] }); const w = { place: 'yard' }, p = m.own(w); assert.equal(p.people[0].feel.trust, 10); assert.equal(m.changes().things.length, 0); p.trouble = 'The cart is burning.'; assert.equal(m.changes().places[0].body.trouble, 'The cart is burning.');
});
test('innocent words pass and stretched ones do not', () => { const w = ['boobs', 'sex']; assert.equal(G.hasWord('A line of lanterns bobs at the bend.', w), false); assert.equal(G.hasWord('booobs', w), true); assert.equal(G.hasWord('s e x', w), true); assert.equal(G.hasWord('Essex road', w), false); const t = G.askFor('typed', 'do what he asks', [{ who: 'story', text: 'x'.repeat(2000) + ' "Show me the bridge," he says.' }]); assert(t.includes('Show me the bridge')); });
test('the director is called every third turn, and at once after a turn is taken back', () => { assert.equal(D.due(null, 0), false); assert.equal(D.due({ sonnetAt: 4 }, 6), false); assert.equal(D.due({ sonnetAt: 4 }, 7), true); assert.equal(D.due({ sonnetAt: 4, again: true }, 4), true); });

test('the storyteller thinking aloud never reaches the page', () => {
  const run = t => { const r = R.reader(); const s = r.feed(`{"kind":"free"}\n${t}`); return (s + r.finish().rest).trim(); };
  assert.equal(run("So I will keep the page to what is actually present: Hobb, Pell, the cell and the flood. Hobb alone speaks next.\n\nHobb's knee creaks as he shifts his weight against the door. He does not unbar it."), "Hobb's knee creaks as he shifts his weight against the door. He does not unbar it.");
  const ok = 'Hobb shakes his head. "I will keep the page," he says. "Let me have a moment." He folds it, and you wait.'; assert.equal(run(ok), ok);
});

test('a look written as a list is read as sentences', () => {
  for (const v of ['["One.", "Two."]', ['One.', 'Two.'], 'One. Two.']) assert.equal(R.prose(v), 'One. Two.');
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { pickRound, openLevel, reviewDate } from '../server/spelling-core.js';
import { headlineFor } from '../server/headlines.js';

const NOW = Date.parse('2027-01-04T12:00:00Z');
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const mk = (prefix, level, count, o = {}) => Array.from({ length: count }, (_, i) =>
  ({ id: prefix + i, word: prefix + i, level, score: null, tried: false, personal: false, next_review_at: null, ...o }));

test('a kid who knows the old bank gets harder words, their own words, and two easy ones', () => {
  const rows = [...mk('e', 1, 497, { score: 8, tried: true }), ...mk('m', 2, 130), ...mk('h', 3, 118), ...mk('p', 0, 3, { personal: true })];
  assert.equal(openLevel(rows), 2);
  const r = pickRound(rows, 12, NOW, rnd);
  assert.equal(new Set(r.map(x => x.id)).size, 12);
  assert.equal(r.filter(x => x.personal).length, 3);
  assert.ok(r.filter(x => x.level === 2).length >= 6);
  assert.equal(r.filter(x => x.level === 3).length, 0);
  assert.ok(r.filter(x => x.level === 1).length >= 2);
});
test('a kid still learning the basics is not given harder words', () => {
  const rows = [...mk('a', 1, 344, { score: 1, tried: true }), ...mk('b', 1, 150, { score: 2, tried: true }),
    ...mk('c', 1, 3, { score: -1, tried: true }), ...mk('m', 2, 130)];
  assert.equal(openLevel(rows), 1);
  const r = pickRound(rows, 12, NOW, rnd);
  assert.equal(r.length, 12);
  assert.equal(r.filter(x => x.level === 2).length, 0);
  assert.equal(r.filter(x => x.id.startsWith('c')).length, 3);
});
test('a tiny list still fills what it can', () => {
  assert.equal(pickRound(mk('a', 1, 5), 12, NOW, rnd).length, 5);
});
test('missed words come straight back, known words wait', () => {
  assert.equal(reviewDate('wrong', -2, NOW), new Date(NOW).toISOString());
  assert.equal(reviewDate('right', 5, NOW), new Date(NOW + 14 * 86400000).toISOString());
});
test('headlines read well', () => {
  const h = headlineFor('pet_trick', 'Estelle', { species: 'Goat', name: 'Biscuit', trick: 'Backflip' });
  assert.match(h.headline, /Goat/); assert.match(h.headline, /Backflip/);
  assert.equal(headlineFor('missed_goal', 'Evan', {}), null);
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { computeBoard, fillWeek, mondayOf, weekday, addDays } from '../server/goals-core.js';

// Monday 2027-01-04 … Saturday 2027-01-09
const T = { math: 10, spanish: 10 };
const min = m => m * 60;
const kid = (id, seconds, extra = {}) => ({ id, targets: T, seconds, off: new Set(), recorded: new Set(), ...extra });
const board = (today, learners, extra = {}) =>
  computeBoard({ today, start: '2027-01-04', learners, offAll: new Set(), familyRecorded: new Set(), ...extra });
const all = (...days) => Object.fromEntries(days.map(d => [d, min(10)]));

test('dates', () => {
  assert.equal(weekday('2027-01-04'), 1);
  assert.equal(weekday('2027-01-10'), 7);
  assert.equal(mondayOf('2027-01-10'), '2027-01-04');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
});

test('a full day completes; one short subject does not', () => {
  const a = board('2027-01-04', [kid('a', { math: all('2027-01-04'), spanish: all('2027-01-04') })]);
  assert.equal(a.learners[0].dayComplete, true);
  assert.equal(a.learners[0].streak, 1);
  const b = board('2027-01-04', [kid('b', { math: all('2027-01-04'), spanish: { '2027-01-04': min(9) } })]);
  assert.equal(b.learners[0].dayComplete, false);
});

test('a long day covers an earlier short day, same subject only', () => {
  const s = { math: { '2027-01-04': min(4), '2027-01-05': min(16) }, spanish: all('2027-01-04', '2027-01-05') };
  const r = board('2027-01-05', [kid('a', s)]);
  assert.deepEqual(r.learners[0].newDays, ['2027-01-04', '2027-01-05']);
  // extra Spanish cannot pay for math
  const t = { math: { '2027-01-04': min(4), '2027-01-05': min(10) }, spanish: { '2027-01-04': min(30), '2027-01-05': min(10) } };
  const q = board('2027-01-05', [kid('a', t)]);
  assert.deepEqual(q.learners[0].newDays, ['2027-01-05']);
  assert.equal(q.learners[0].owedSeconds, min(6));
});

test('a long day covers a later short day', () => {
  const s = { math: { '2027-01-04': min(20) }, spanish: all('2027-01-04', '2027-01-05') };
  const r = board('2027-01-05', [kid('a', s)]);
  assert.deepEqual(r.learners[0].newDays, ['2027-01-04', '2027-01-05']);
});

test('Saturday is makeup time, Sunday is not', () => {
  const mon_thu = all('2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07');
  const base = { spanish: all('2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07', '2027-01-08') };
  const sat = board('2027-01-09', [kid('a', { ...base, math: { ...mon_thu, '2027-01-09': min(10) } })]);
  assert.equal(sat.learners[0].streak, 5);
  assert.deepEqual(sat.learners[0].perfectWeeks, ['2027-01-04']);
  const sun = board('2027-01-10', [kid('a', { ...base, math: { ...mon_thu, '2027-01-10': min(10) } })]);
  assert.deepEqual(sun.learners[0].perfectWeeks, []);
  assert.equal(sun.learners[0].streak, 0);
});

test('extra time does not leak into another week', () => {
  const s = { math: { '2027-01-09': min(60) }, spanish: all('2027-01-11') };
  const r = board('2027-01-11', [kid('a', s)]);
  assert.equal(r.learners[0].dayComplete, false);
});

test('a short day this week keeps the streak alive until Saturday ends', () => {
  const done = all('2027-01-04', '2027-01-06');
  const wed = board('2027-01-06', [kid('a', { math: done, spanish: done })]);
  assert.equal(wed.learners[0].streak, 2);
  assert.equal(wed.learners[0].week[1].status, 'short');
  const nextMon = board('2027-01-11', [kid('a', { math: done, spanish: done })]);
  assert.equal(nextMon.learners[0].streak, 0);
});

test('days off are skipped, for one learner or for everyone', () => {
  const d = all('2027-01-04', '2027-01-06', '2027-01-07', '2027-01-08');
  const r = board('2027-01-08', [kid('a', { math: d, spanish: d }, { off: new Set(['2027-01-05']) })]);
  assert.equal(r.learners[0].streak, 4);
  assert.deepEqual(r.learners[0].perfectWeeks, ['2027-01-04']);
  const f = board('2027-01-05', [
    kid('a', { math: all('2027-01-05'), spanish: all('2027-01-05') }),
    kid('b', {}, { off: new Set(['2027-01-05']) }),
  ]);
  assert.deepEqual(f.newFamilyDays, ['2027-01-05']);
});

test('a two-day week is not a perfect week', () => {
  const d = all('2027-01-04', '2027-01-05');
  const r = board('2027-01-08', [kid('a', { math: d, spanish: d })], { offAll: new Set(['2027-01-06', '2027-01-07', '2027-01-08']) });
  assert.deepEqual(r.learners[0].perfectWeeks, []);
});

test('the family day needs everybody, and a makeup fills it later', () => {
  const full = { math: all('2027-01-04'), spanish: all('2027-01-04') };
  const one = board('2027-01-04', [kid('a', full), kid('b', { math: all('2027-01-04') })]);
  assert.deepEqual(one.newFamilyDays, []);
  const later = board('2027-01-09', [kid('a', full), kid('b', { math: all('2027-01-04'), spanish: { '2027-01-09': min(10) } })]);
  assert.deepEqual(later.newFamilyDays, ['2027-01-04']);
});

test('a finished day stays finished when targets change', () => {
  const r = board('2027-01-05', [kid('a', { math: all('2027-01-04') }, { targets: { math: 30 }, recorded: new Set(['2027-01-04']) })]);
  assert.equal(r.learners[0].week[0].status, 'done');
  assert.deepEqual(r.learners[0].newDays, []);
});

test('last Friday, made up Saturday, is still found on Monday', () => {
  const s = { math: { '2027-01-09': min(10) }, spanish: { '2027-01-09': min(10) } };
  const r = board('2027-01-11', [kid('a', s)]);
  assert.deepEqual(r.learners[0].newDays, ['2027-01-04']);   // earliest short day first
});

test('nothing before the start date counts', () => {
  const r = computeBoard({ today: '2027-01-06', start: '2027-01-06', offAll: new Set(), familyRecorded: new Set(),
    learners: [kid('a', { math: { '2027-01-05': min(50), '2027-01-06': min(1) }, spanish: all('2027-01-06') })] });
  assert.equal(r.learners[0].dayComplete, false);
  assert.equal(r.learners[0].week[0].status, 'before');
});

test('weekend shows no bars but still shows what is owed', () => {
  const d = all('2027-01-04', '2027-01-05', '2027-01-06', '2027-01-07');
  const r = board('2027-01-09', [kid('a', { math: d, spanish: { ...d, '2027-01-08': min(10) } })]);
  assert.equal(r.learners[0].isSchoolDay, false);
  assert.equal(r.learners[0].subjects.find(s => s.slug === 'math').owed, min(10));
});

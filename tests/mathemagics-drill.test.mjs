import test from 'node:test';
import assert from 'node:assert';
import * as Z from '../server/mathemagics-drill.js';

test('a quick set is ten small facts with a time limit each', () => {
  for (let k = 0; k < 200; k++) {
    const set = Z.drill([], {});
    assert.equal(set.length, 10);
    for (const p of set) {
      assert.ok(p.answer >= 0 && p.answer <= 144 && p.ms >= 4000 && p.ms <= 14000);
      if (p.op === 'add') assert.ok(p.answer <= 20);
      if (p.op === 'sub') assert.ok(p.a <= 20);
      if (p.op === 'mul') assert.ok(p.a <= 12 && p.b <= 12);
    }
  }
});

test('scoring and the pace of sets', () => {
  assert.deepEqual([10, 9, 8, 6, 5, 0].map(n => Z.grade(n, 10)), ['good', 'good', 'rough', 'rough', 'fail', 'fail']);
  assert.ok(Z.easeAfter(1, 'fail') > 1 && Z.easeAfter(1, 'good') < 1);
  const w = { quiet: 0, due: 4 }; assert.ok(!Z.due(w)); w.quiet = 4; assert.ok(Z.due(w)); Z.mathed(w); assert.equal(w.quiet, 0); assert.ok(w.due >= 3 && w.due <= 7);
});

test('every topic makes a problem its own answer solves', () => {
  for (const topic of Object.keys(Z.TOPICS)) for (let tier = 1; tier <= 4; tier++) for (let k = 0; k < 200; k++) {
    const p = Z.problem([topic], tier, []);
    assert.ok(Z.judge(p, (p.answers || [p.answer]).join(', ')), `${topic} ${tier}: ${p.eq} ${p.ask}`);
    assert.ok(!Z.judge(p, '-98765'));
  }
});

test('with too little energy a spell does part of the job and hurts nobody', () => {
  const w = { gems: [], strain: 0, health: 100 };
  const paid = Z.draw(w, { energy: 96 });
  assert.ok(paid.part > 0 && paid.part < 1); assert.equal(w.health, 100);
});

test('a gem gives what it holds and stops at empty, never bursting', () => {
  const w = { gems: [{ id: 'g', name: 'a gem', cap: 100, held: 30 }], strain: 24 };
  const paid = Z.draw(w, { energy: 60 });
  assert.equal(paid.part, 0.5); assert.equal(w.gems.length, 1); assert.equal(w.gems[0].held, 0);
});

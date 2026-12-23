import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../games/typing/core.js';

const story = [1,2,3,4,5,6,7,8,9].flatMap(b => C.parseStory(readFileSync(new URL(`../games/typing/story/book${b}.txt`, import.meta.url), 'utf8')));
const at = (wpm, base = wpm, baseChapter = 1) => ({ ...C.newSkill(), wpm, base, baseChapter, lines: 40, acc: .95 });

test('the story is whole: 108 chapters in order, each with a fight or chase, all typable', () => {
  assert.equal(story.length, 108);
  story.forEach((c, i) => {
    assert.equal(c.n, i + 1);
    assert.ok(c.scenes.some(C.isFill), `chapter ${c.n} has no fight`);
    for (const s of c.scenes) {
      if (s.foe) assert.ok(C.FOES[s.foe], s.foe);
      if (s.t === 'choice') assert.ok(s.options.length >= 2);
      for (const t of [s.text, ...(s.lines || []), ...(s.a || []), ...(s.d || []), ...(s.options || []).map(o => o.text)]) if (t) assert.match(t, /^[\x20-\x7e]+$/);
    }
  });
});

test('two choices never start out identical at any level', () => {
  for (const c of story) for (const s of c.scenes) if (s.t === 'choice') for (const st of [1, 2, 3]) {
    const o = s.options.map(x => C.tidy(x.text, st));
    assert.equal(new Set(o).size, o.length);
    for (const a of o) for (const b of o) if (a !== b) assert.ok(!b.startsWith(a), `${c.n}: ${a}`);
  }
});

test('every chapter plans to about ten minutes for slow and fast typists', () => {
  for (const w of [15, 25, 40, 60]) for (const c of story) {
    const g = w * 1.03, st = C.stageOf(at(w), c.n); let t = 62;
    c.scenes.forEach((s, i) => { t += C.isFill(s) ? C.fillBudget(c, i, g, st, t) : C.sceneSeconds(s, g, st); });
    assert.ok(t >= 590 && t < 700, `chapter ${c.n} at ${w} wpm: ${Math.round(t)}s`);
  }
});

test('good typing is safe, sloppy typing hurts, terrible typing hurts most', () => {
  const g = 30, q = (wpm, acc) => C.judge({ wpm, acc }, g);
  assert.equal(C.dodge(q(31, .98), 4).hurt, 0);
  assert.equal(C.dodge(q(27, .93), 4).hurt, 1);
  assert.equal(C.dodge(q(18, .93), 4).hurt, 2);
  assert.equal(C.dodge(q(10, .8), 4).hurt, 4);
  assert.ok(C.strike(q(31, 1), 10, true).crit);
  assert.ok(C.strike(q(31, 1), 10, true).harm > C.strike(q(20, .93), 10, false).harm);
  assert.equal(C.strike(q(60, .7), 10, false).harm, 0, 'mashing keys fast does nothing');
});

test('the bar rises over the months but stays within reach', () => {
  assert.ok(C.goalWpm(at(20, 20), 30) > C.goalWpm(at(20, 20), 2));
  assert.ok(C.goalWpm(at(20, 20), 108) <= 20 * 1.121);
  assert.ok(C.goalWpm(at(40, 20), 50) >= 40);
});

test('one odd line cannot swing the level', () => {
  let s = at(30); s = C.learn(s, C.measure({ chars: 40, ms: 200, misses: 0 }), 3);
  assert.ok(s.wpm < 33);
});

test('lines shrink and simplify for beginners, and keep the whole story', () => {
  const t = 'Carl dropped to the ground, | and rolled to the side | to avoid the incoming arrow.';
  const easy = C.fit(t, 1, 26), full = C.fit(t, 3, 150);
  assert.equal(easy.type, 'carl dropped to the ground');
  assert.equal(easy.rest, 'and rolled to the side to avoid the incoming arrow.');
  assert.equal(full.rest, '');
  assert.equal(C.fillNames('@ raised {s} blade. {E} was ready.', { name: 'Claire', kind: 'girl' }), 'Claire raised her blade. She was ready.');
});

test('warmups use weak keys', () => {
  const keys = Object.fromEntries([...'etaoinshr'].map(k => [k, { n: 20, miss: 0, ms: 200 }])); keys.q = { n: 10, miss: 6, ms: 500 };
  assert.equal(C.weakKeys({ keys })[0], 'q');
  assert.match(C.drill(['quick', 'cat', 'quit', 'queen', 'dog', 'quiet'], ['q'], 40), /q/);
});

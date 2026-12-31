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

test('chapters stay near seven or eight minutes with every line typed in full', () => {
  for (const [w, most] of [[18, 14.5], [28, 10], [40, 8.5], [60, 8]]) {
    const mins = story.map(c => {
      const g = w * 1.03; let t = 62;
      c.scenes.forEach((s, i) => { t += C.isFill(s) ? C.fillBudget(c, i, g, t) : C.sceneSeconds(s, g); });
      assert.ok(t >= 300, `chapter ${c.n} at ${w} wpm is short`);
      assert.ok(t / 60 <= most, `chapter ${c.n} at ${w} wpm: ${(t / 60).toFixed(1)} min`);
      return t / 60;
    }).sort((a, b) => a - b);
    assert.ok(mins[54] < (w < 20 ? 10.7 : 8.6), `${w} wpm: middle chapter ${mins[54].toFixed(1)} min`);
  }
});

test('fast typists face more foes in the same time', () => {
  const fights = w => { const g = w * 1.03; let n = 0; for (const c of story) { let t = 62; c.scenes.forEach((s, i) => { if (!C.isFill(s)) { t += C.sceneSeconds(s, g); return; } const b = C.fillBudget(c, i, g, t); t += b; n += b / C.lineSeconds(g); }); } return n / story.length; };
  assert.ok(fights(40) > fights(28) && fights(28) > fights(18));
  console.log('fight lines per chapter at 18, 28, 40, 60 wpm:', [18, 28, 40, 60].map(w => fights(w).toFixed(1)).join(', '));
  assert.ok(C.weight(60, 18) > C.weight(60, 40), 'a long line is a heavier blow for a slow typist');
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

test('everyone types the whole line, in simpler form for beginners', () => {
  const t = 'Carl dropped to the ground, | and rolled to the side | to avoid the incoming arrow.';
  assert.equal(C.whole(t, 1), 'carl dropped to the ground and rolled to the side to avoid the incoming arrow');
  assert.equal(C.whole(t, 3), 'Carl dropped to the ground, and rolled to the side to avoid the incoming arrow.');
  assert.equal(C.fillNames('@ raised {s} blade. {E} was ready.', { name: 'Claire', kind: 'girl' }), 'Claire raised her blade. She was ready.');
});

test('warmups use weak keys', () => {
  const keys = Object.fromEntries([...'etaoinshr'].map(k => [k, { n: 20, miss: 0, ms: 200 }])); keys.q = { n: 10, miss: 6, ms: 500 };
  assert.equal(C.weakKeys({ keys })[0], 'q');
  assert.match(C.drill(['quick', 'cat', 'quit', 'queen', 'dog', 'quiet'], ['q'], 40), /q/);
});

test('every place in the story has a living scene', async () => {
  const { SCENES } = await import('../games/typing/scene.js');
  for (const c of story) for (const p of [c.place, ...c.scenes.filter(s => s.at).map(s => s.at)]) assert.ok(SCENES.includes(p), p);
});

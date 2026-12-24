import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as C from '../games/typing/core.js';
import { DEFEND, SETS, SPECIAL } from '../games/typing/lines.js';

const story = [1,2,3,4,5,6,7,8,9].flatMap(b => C.parseStory(readFileSync(new URL(`../games/typing/story/book${b}.txt`, import.meta.url), 'utf8')));
const hero = { name: 'Claire', kind: 'girl' };

test('every extra line is one finished sentence with no loose parts', () => {
  for (const t of [...Object.values(SETS), ...Object.values(DEFEND), ...Object.values(SPECIAL)].flat()) {
    const said = C.fillNames(t.replaceAll('#', 'the wolf'), hero);
    assert.match(said, /[.!?]"?$/, t); assert.doesNotMatch(said, /[@#{}|]|  /, t); assert.ok(said.length <= 110, t);
  }
});

test('every foe has its own attacks, and every chase has its own lines', () => {
  for (const c of story) for (const s of c.scenes) {
    if (s.t === 'fight') { assert.ok(DEFEND[s.foe]?.length >= 5, s.foe); assert.ok(SPECIAL[s.foe]?.length >= 2, s.foe); }
    if (s.t === 'chase') assert.ok(s.r.length >= 5, `chapter ${c.n}`);
  }
});

test('extra lines do not repeat until the rest have had a turn', () => {
  const seen = [], got = Array.from({ length: 14 }, () => C.extraLine('def', 'crab', { seen }));
  assert.equal(new Set(got).size, 14);
  for (let i = 0; i < 300; i++) assert.ok(C.extraLine('atk', 'crab', { seen }));
  assert.ok(C.extraLine('def', 'duelist', { name: 'Corin' }).length);
});

test('nobody turns up before the hero has met them, or when they are elsewhere', () => {
  for (const [ch, no] of [[1, /Pip|Bram/], [4, /Bram/], [81, /Pip|Bram/], [96, /Pip|Bram/]]) {
    const seen = []; for (let i = 0; i < 200; i++) assert.doesNotMatch(C.extraLine('atk', 'wolf', { seen, chapter: ch }), no);
  }
});

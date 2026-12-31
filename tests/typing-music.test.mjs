import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { TRACKS, moodOf } from '../games/typing/music.js';
import { parseStory } from '../games/typing/core.js';
import { baseOf } from '../games/typing/scene.js';

test('every scene in the story has music, and every track has its file', () => {
  for (const k of Object.keys(TRACKS)) assert.ok(existsSync(new URL(`../games/typing/music/${k}.mp4`, import.meta.url)), k);
  const used = new Set();
  for (let b = 1; b <= 9; b++) for (const c of parseStory(readFileSync(new URL(`../games/typing/story/book${b}.txt`, import.meta.url), 'utf8'))) {
    let place = c.place;
    for (const s of c.scenes) { if (s.at) place = baseOf(s.at); const m = moodOf(s, c.n, place); assert.ok(TRACKS[m], m); used.add(m); }
  }
  assert.deepEqual([...used].sort(), ['boss', 'chase', 'fight', 'hush', 'mystery', 'sneak', 'tender', 'travel']);
});
test('loops run forward', () => { for (const t of Object.values(TRACKS)) if (!t.once) assert.ok(t.b - t.a > 30); });

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { deck, openPack } from '../games/typing/voices.js';

test('every clip gets a turn before any repeats, and never twice in a row', () => {
  const next = deck([1, 2, 3, 4, 5]); let last;
  for (let r = 0; r < 200; r++) { const got = [1, 2, 3, 4, 5].map(() => { const x = next(); assert.notEqual(x, last); return last = x; }); assert.equal(new Set(got).size, 5); }
  assert.equal(deck([7])(), 7);
});

test('the published voices are locked', async () => {
  const f = readFileSync(new URL('../games/typing/voices/family.bin', import.meta.url));
  assert.ok(!f.includes('clips') && !f.includes('ftyp'));
  const wrong = Buffer.alloc(32, 1).toString('base64');
  await assert.rejects(openPack(f.buffer.slice(f.byteOffset, f.byteOffset + f.length), wrong));
});

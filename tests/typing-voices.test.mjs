import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { deck, HIT, DOWN } from '../games/typing/voices.js';

test('every clip gets a turn before any repeats, and never twice in a row', () => {
  const next = deck([1, 2, 3, 4, 5]); let last;
  for (let r = 0; r < 200; r++) { const got = [1, 2, 3, 4, 5].map(() => { const x = next(); assert.notEqual(x, last); return last = x; }); assert.equal(new Set(got).size, 5); }
  assert.equal(deck([7])(), 7);
});

test('every listed voice has a file', () => {
  for (const n of [...HIT, ...DOWN]) assert.ok(existsSync(new URL(`../games/typing/voices/${n}.m4a`, import.meta.url)), n);
});

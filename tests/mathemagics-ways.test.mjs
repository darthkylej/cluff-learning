import test from 'node:test';
import assert from 'node:assert';
import { arrange, pieceOf } from '../server/mathemagics-scene.js';

const NAMES = ['the oak door', 'an iron gate', 'a narrow archway', 'stairs up', 'a tunnel', 'the old gate', 'a wooden bridge', 'a cave mouth'];
const place = (art, ways) => ({ id: 'p', name: 'A Place', art, look: '', things: [], people: [], exits: NAMES.slice(0, ways).map((name, i) => ({ id: `e${i}`, name, blocked: i % 2 ? 'Shut.' : '' })) });
const world = { hero: { who: 'boy' }, party: [], sky: 'day', items: [] };
const WIDE = { grate: 1.78, block: 1.33, ladder: 0.48 };

test('ways out never stand on one another, even when saved on the same spot', () => {
  for (const art of ['hall', 'cottage', 'cave', 'village', 'fort', 'road']) for (let n = 2; n <= 5; n++) {
    const p = place(art, n); for (const e of p.exits) e.spot = { x: 960, y: 822 };
    const doors = arrange(p, world).pieces.filter(q => q.id.startsWith('way-')).map(q => ({ ...q, w: q.h * (WIDE[q.pic.replace('-open', '')] || (q.pic.startsWith('bridge') ? 2.7 : 0.95)) }));
    for (const a of doors) for (const b of doors) {
      if (a.id >= b.id || Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h) < 30) continue;
      const over = (a.w + b.w) / 2 - Math.abs(a.x - b.x);
      assert.ok(over < (n > 4 ? 90 : 45), `${art} ${n}: ${a.pic} and ${b.pic} overlap by ${over}`);
    }
  }
});

test('prison shackles are only drawn for shackles', () => {
  const pic = name => pieceOf({ name })?.pic;
  for (const n of ['a short length of chain fixed to the wall', 'iron shackles', 'rusty chains']) assert.equal(pic(n), 'chains', n);
  for (const n of ['iron chain', 'ferry chain', 'chandelier chain', 'brass bell on a chain', 'iron hook on a chain', 'a chain of links']) assert.notEqual(pic(n), 'chains', n);
  assert.equal(pic('tin bucket on a chain'), 'bucket');
  assert.equal(pic('a glass lantern on the hut shelf'), 'lantern');
});

test('nothing hangs in the open sky', () => {
  const p = place('road', 1); p.things = [{ id: 't', name: 'a copper pot' }];
  assert.ok(!arrange(p, world).pieces.some(q => q.id === 't'));
});

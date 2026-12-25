/* ============================================================
   The picture of the scene, built from the tables.

   Every person, thing and way out has a record. This file gives
   each one a painted piece and a spot to stand in. A spot is chosen
   once and kept in the record, so a room looks the same whenever
   the hero comes back, and changes only when something moves.

   The picture is 1920 x 1080. x is the middle of a piece, y is where
   it stands, h is how tall it is. The wall meets the floor at 820.
   Rooms arranged by hand are the `scenes` row of mathemage_lore.
============================================================ */
const WALL = 822;
const seed = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const roll = t => { let n = seed(t) || 1; return () => (n = (Math.imul(n, 48271) >>> 0) % 2147483647) / 2147483647; };
const low = s => String(s || '').toLowerCase();

/* ── Which piece is it? The first line that fits ────────────── */
// [ words, piece, height, where: floor | small | wall | none ]
const THINGS = [
  [/\b(door|gate|portcullis|grille|grate|trapdoor|bar across)\b/, null],            // drawn as ways out
  [/\bkey ?ring|ring of keys|keys\b/, 'key-ring', 52, 'small'], [/\bkey\b/, 'key', 46, 'small'], [/\b(winch|windlass)\b/, 'winch', 240, 'floor'],
  [/\b(coins?|money|gold pieces)\b/, 'coins', 44, 'small'], [/\brope\b/, 'rope', 62, 'small'], [/\b(letter|note|envelope|scroll)\b/, 'letter', 40, 'small'], [/\bspoon\b/, 'spoon', 48, 'small'], [/\bnail\b/, 'nail', 40, 'small'],
  [/\b(tin cup|cup|mug|tankard)\b/, 'tin-cup', 44, 'small'], [/\b(flour|bread|dough|kitchen) table\b/, 'flour-table', 225, 'floor'], [/\btable\b/, 'card-table', 210, 'floor'], [/\bstool\b/, 'stool', 135, 'floor'], [/\bbench\b/, 'bench', 125, 'floor'],
  [/\b(bed|cot|heap of (damp )?straw|pile of straw)\b/, 'straw-bed', 150, 'floor'], [/\bchains?\b/, 'chains', 190, 'wall'], [/\b(weapon|sword|empty)? ?rack\b/, 'rack', 230, 'floor'], [/\bsoup cart\b/, 'soup-cart', 235, 'floor'],
  [/\b(hearth|fireplace)\b/, 'hearth', 500, 'back'], [/\b(copper|hanging)( \w+)? (pots?|pans?)\b/, 'copper-pots', 185, 'wall'], [/\b(loaf|loaves|bread)\b/, 'loaves', 78, 'small'], [/\b(sack|bag)\b/, 'flour-sack', 135, 'floor'],
  [/\b(shelf|shelves)\b|\bjars\b/, 'jar-shelf', 230, 'wall'], [/\b(butcher|chopping) ?block\b/, 'butcher-block', 160, 'floor'], [/\b(milk pail|pail of milk|churn)\b/, 'milk-pail', 105, 'floor'], [/\b(bucket|pail)\b/, 'bucket', 100, 'floor'],
  [/\b(keg|cask)\b/, 'keg', 130, 'floor'], [/\bbarrel\b/, 'barrel', 165, 'floor'], [/\b(crate|box)\b/, 'crate', 125, 'floor'], [/\b(chest|strongbox)\b/, 'chest', 125, 'floor'], [/\bbasket\b/, 'basket', 100, 'floor'], [/\b(jug|pitcher|clay pot|urn)\b/, 'jug', 92, 'floor'],
  [/\btorch\b/, 'torch', 185, 'wall'], [/\b(brazier)\b/, 'brazier', 195, 'floor'], [/\b(campfire|fire pit|bonfire)\b/, 'campfire', 130, 'floor'], [/\bcandle\b/, 'candle', 64, 'small'], [/\boil lamp\b/, 'oil-lamp', 58, 'small'], [/\blantern\b/, 'lantern', 88, 'small'], [/\bladder\b/, 'ladder', 420, 'back'],
  [/\b(firewood|cordwood|stacked logs|wood ?pile)\b/, 'firewood', 130, 'floor'], [/\bstump\b/, 'stump', 130, 'floor'], [/\bdriftwood\b/, 'driftwood', 130, 'floor'], [/\b(fallen |hollow |mossy |rotten )?log\b/, 'log', 125, 'floor'], [/\b(branch|bough)\b/, 'branch', 135, 'floor'], [/\b(leaves|leaf pile)\b/, 'leaves', 110, 'floor'],
  [/\b(mushrooms?|toadstools?)\b/, 'mushrooms', 105, 'floor'], [/\b(wild)?(flowers?|blossoms)\b/, 'flowers', 120, 'floor'], [/\b(berry|berries)\b/, 'berry-bush', 160, 'floor'], [/\b(bush|shrub|hedge)\b/, 'bush', 150, 'floor'], [/\bferns?\b/, 'ferns', 140, 'floor'], [/\b(thorns?|brambles?|briars?)\b/, 'thorns', 165, 'floor'], [/\b(reeds?|rushes)\b/, 'reeds', 175, 'floor'],
  [/\b(apple|fruit) tree\b/, 'apple-tree', 480, 'back'], [/\b(pine|fir|spruce)( tree)?$/, 'pine', 600, 'back'], [/\bwillow( tree)?$/, 'willow', 560, 'back'], [/\bbirch( tree)?$/, 'birch', 590, 'back'], [/\bdead tree\b/, 'dead-tree', 540, 'back'], [/\b(oak|tree)$/, 'oak', 590, 'back'],
  [/\b(standing stone|milestone|menhir)\b/, 'standing-stone', 260, 'floor'], [/\b(boulder|rock)$/, 'boulder', 200, 'floor'], [/\b(pebbles|river stones)\b/, 'pebbles', 62, 'small'], [/\bflat (stone|rock)\b/, 'flat-stone', 70, 'floor'], [/\b(rocks|stones|rubble)$/, 'rock-pile', 115, 'floor'],
];
const LAMP = { torch: [0.18, 300], hearth: [0.72, 420], brazier: [0.25, 280], campfire: [0.45, 280], candle: [0.2, 150], 'oil-lamp': [0.2, 130], lantern: [0.6, 210], 'lantern-hanging': [0.75, 260] };
const OUT = /\b(out|doused|unlit|dead|snuffed|cold|empty|broken)\b/, GONE = /\b(smashed|shattered|destroyed|in pieces|burned up|burnt up|in splinters)\b/, SHOVED = /\b(shoved|pushed|slid|dragged|moved|aside|sideways|knocked|toppled|tipped|kicked|rolled|swung)\b/;
export function pieceOf(t) {
  const n = low(t.name), hit = THINGS.find(([w]) => w.test(n)); if (!hit || !hit[1] || GONE.test(low(t.now))) return null;
  let [, pic, h, where] = hit; if (pic === 'chest' && /\bopen/.test(low(t.now))) { pic = 'chest-open'; h = 155; } if (pic === 'torch' && OUT.test(low(t.now))) pic = 'torch-out';
  return { pic, h, where };
}
// Shut and open versions of the same way out are the same size.
const OPENS = { 'door-oak': 'door-oak-open', 'door-iron': 'door-iron-open', 'door-cell': 'door-cell-open', portcullis: 'portcullis-open', grate: 'grate-open', block: 'block-open' };
const WAYS = [[/\bportcullis|iron gate\b/, 'portcullis', 460], [/\b(cell door|barred door|bars)\b/, 'door-cell', 430], [/\b(iron|banded|heavy) door\b/, 'door-iron', 430], [/\b(door|gate)\b/, 'door-oak', 430], [/\b(grate|trapdoor|hatch)\b/, 'grate', 130], [/\b(loose stone|gap|hole)\b/, 'block', 170],
  [/\b(stairs?|steps|stairway)\b.*\bdown\b|\bdown\b.*\b(stairs?|steps)\b|\bcellar\b/, 'stairs-down', 380], [/\b(stairs?|steps|stairway)\b/, 'stairs-up', 400], [/\b(tunnel|drain|pipe|sewer)\b/, 'tunnel', 400], [/\bladder\b/, 'ladder', 440], [/\b(warm|bright|lit)\b.*\b(doorway|arch|passage)\b/, 'arch-warm', 430], [/\b(arch|archway|doorway|passage|corridor|hall|cave|mouth|opening)\b/, 'arch-dark', 430]];

/* ── Places nobody arranged by hand ─────────────────────────── */
const PAINTED = { bridge: 'bridge', city: 'city', rooftops: 'rooftops', temple: 'temple' }, INSIDE = { mine: 'mine', forge: 'forge', crystal: 'crystal', cell: null };
const SKY = { day: 'sky-day', evening: 'sky-evening', night: 'sky-night', storm: 'sky-storm' };
const AMBIENT = { day: '#ffffff', evening: '#eab596', night: '#7c90d6', storm: '#95a3bd' }, HAZE = { day: '#a9cdf0', evening: '#d98a55', night: '#24407f', storm: '#33495f' };
// Sky, mountains, trees, houses, water and ground: different for every place, but always
// the same for one place. far: the backdrop. front: standing on the ground, behind everyone.
const GREEN = ['oak', 'birch', 'willow', 'young-tree', 'twisted-tree', 'pine', 'pine-short', 'apple-tree'], SICK = ['dead-tree', 'rotten-oak', 'vine-tree', 'broken-tree', 'hollow-tree', 'thorn-tree'];
const LAND = {
  wood:      { ground: 'ground-forest', back: ['far-forest'], low: ['hill', 'hills'], trees: [GREEN, 7], feet: ['bush', 'ferns', 'mushrooms', 'log-mossy', 'stump', 'berry-bush', 'flowers'], fall: 0.2 },
  heartwood: { ground: 'ground-forest', back: ['far-forest'], low: ['hill-rocky'], trees: [SICK, 7], feet: ['thorns', 'mushrooms', 'stump', 'log', 'sharp-rocks', 'thorns'], gloom: '#a9b39a' },
  village:   { ground: 'ground-road', back: ['far-forest', 'hills'], low: ['hill', 'hills'], houses: 4, trees: [['oak', 'apple-tree', 'birch', 'young-tree'], 3], feet: ['flowers', 'bush', 'flowers', 'berry-bush'], sight: 'far-windmill', fall: 0.15 },
  road:      { ground: 'ground-road', tall: 1, low: ['hill', 'hills', 'mountain-green'], trees: [['oak', 'birch', 'pine', 'young-tree'], 3], feet: ['tall-grass', 'rock-pile', 'bush', 'flowers', 'standing-stone'], sight: ['far-castle', 'far-city', 'far-tower', 'far-village'] },
  river:     { ground: 'ground-grass', water: ['river', 'river', 'lake'], tall: 2, low: ['mountain-green', 'hills', 'far-forest'], near: ['reeds', 'cattails', 'boulder-mossy', 'driftwood', 'ferns'] },
  marsh:     { ground: 'ground-marsh', back: ['far-forest'], low: ['hill'], trees: [['willow', 'willow', 'dead-tree', 'twisted-tree'], 4], feet: ['reeds', 'cattails', 'marsh-stump', 'lily-pads', 'reeds', 'cattails'], gloom: '#d3dfc9' },
  foothills: { ground: 'ground-rock', tall: 3, low: ['ridge', 'hill-rocky', 'mountain-green'], trees: [['pine', 'pine-short', 'pine'], 3], feet: ['boulder', 'sharp-rocks', 'rock-pile', 'standing-stone', 'tall-grass'] },
  shore:     { ground: 'ground-sand', water: ['sea'], trees: [['palm'], 1], near: ['driftwood', 'seaweed', 'rock-pile', 'pebbles', 'boulder'] },
};
const HOUSES = ['cottage-thatched', 'cottage-stone', 'cottage-crooked', 'hut', 'tall-house'], TALL = { 'far-forest': 200, 'far-castle': 330, 'far-city': 260, 'far-tower': 330, 'far-village': 190, 'far-windmill': 300, oak: 600, willow: 570, birch: 600, pine: 620, 'pine-short': 440, 'young-tree': 420, 'apple-tree': 480, 'twisted-tree': 560, palm: 560, 'red-tree': 560, 'gold-tree': 560,
  'cottage-thatched': 390, 'cottage-stone': 400, 'cottage-crooked': 410, hut: 350, 'tall-house': 520, bush: 150, 'berry-bush': 160, ferns: 140, mushrooms: 105, log: 120, 'log-mossy': 115, stump: 125, flowers: 120, thorns: 170, 'sharp-rocks': 190, 'rock-pile': 110, 'standing-stone': 260, 'tall-grass': 150, reeds: 175, cattails: 190, 'marsh-stump': 200, 'lily-pads': 70, boulder: 210, 'boulder-mossy': 180, driftwood: 130, seaweed: 90, pebbles: 60 };
function landscape(place) {
  const r = roll(place.id + place.name), pick = a => Array.isArray(a) ? a[Math.floor(r() * a.length)] : a, L = LAND[place.art] || LAND.road, far = [], autumn = r() < (L.fall || 0), n = Math.round, tallOf = (p, d) => TALL[p] || d;
  for (let i = 0; i < (L.tall || 0); i++) far.push({ pic: pick(['mountain-peak', 'mountain-broad', 'mountain-twin']), x: n(200 + (i + r() * 0.8) * 1600 / L.tall), y: 866, h: n(430 + r() * 230), haze: 0.52 });
  for (let i = 0; i < 4 && L.low; i++) { const p = pick(L.low); far.push({ pic: p, x: n(130 + i * 495 + r() * 160), y: 872, h: n(tallOf(p, 240) + r() * 100), haze: 0.32 }); }
  if (L.sight && r() < 0.75) { const p = pick(L.sight); far.push({ pic: p, x: n(1150 + r() * 500), y: 856, h: tallOf(p), haze: 0.22 }); }
  for (let i = 0; i < 4 && L.back; i++) far.push({ pic: 'far-forest', x: n(120 + i * 480 + r() * 60), y: 872, h: n((L.houses ? 210 : 330) + r() * 60), haze: 0.24 });
  // Standing on the ground: trees and houses first, small things at their feet.
  const spots = []; if (L.houses) { const kinds = HOUSES.slice().sort(() => r() - 0.5); for (let i = 0; i < L.houses; i++) spots.push({ pic: kinds[i], x: n(190 + i * 500 + r() * 70), y: n(862 + r() * 14), home: true }); }
  if (L.trees) for (let i = 0, [kinds, many] = L.trees; i < many; i++) { let p = pick(kinds); if (autumn && r() < 0.7) p = pick(['red-tree', 'gold-tree']); spots.push({ pic: p, x: n(L.houses ? 440 + i * 500 + r() * 60 : 60 + (i + r() * 0.7) * 1840 / many), y: n(846 + r() * 26) }); }
  spots.sort((a, b) => a.y - b.y); if (L.feet) for (let i = 0; i < 5; i++) spots.push({ pic: pick(L.feet), x: n(90 + i * 400 + r() * 260), y: n(882 + r() * 12) });
  for (const s of spots) far.push({ ...s, h: n(tallOf(s.pic, 300) * (0.9 + r() * 0.2)), front: true });
  if (L.near) for (let i = 0; i < 4; i++) { const p = pick(L.near); far.push({ pic: p, x: n(100 + i * 520 + r() * 300), y: n(922 + r() * 14), h: n(tallOf(p, 120) * 0.9), front: true }); }
  return { far, water: L.water ? pick(L.water) : null, ground: L.ground, ...(L.gloom ? { gloom: L.gloom } : {}) };
}

/* ── Finding room ───────────────────────────────────────────── */
const clash = (x, w, taken) => taken.some(t => Math.abs(t.x - x) < (t.w + w) / 2);
function free(xs, w, taken) { return xs.find(x => !clash(x, w, taken)) ?? xs[0]; }
const ROW = [1140, 840, 1400, 1620, 1790, 300, 160, 980, 480], BACK = [700, 1230, 430, 1560, 960, 1760, 180];

/* place: a scene from the map. w: the world. set: the arrangements made by hand.
   Fills in the spots that are missing and returns what the page draws. */
export function arrange(place, w, set = {}, back = false) {
  const own = set[place.id] || {}, here = place.people.concat(w.party || []), pieces = [], lamps = (own.lamps || []).map(l => ({ ...l })), taken = [], inside = !!own.room || place.art in INSIDE;
  const sky = own.sky || (inside && !own.outside ? null : w.sky || (own.outside ? 'night' : 'day')), outside = !inside || own.outside;
  const lit = (pic, x, y, h, on = true) => { const l = LAMP[pic]; if (l && on) lamps.push({ x, y: Math.round(y - h * (1 - l[0])), r: l[1], id: pic }); };

  /* What the room is made of */
  const s = { id: place.id, ambient: own.ambient || (outside ? AMBIENT[sky] : '#9a93a0') };
  if (own.room) s.room = own.room; else if (own.outside) Object.assign(s, { sky: SKY[sky], ground: own.ground });
  else if (PAINTED[place.art]) { s.room = `typing/img/place-${PAINTED[place.art]}.webp`; if (sky === 'day') s.ambient = '#ffffff'; }
  else if (inside) { s.room = INSIDE[place.art] ? `typing/img/place-${INSIDE[place.art]}.webp` : 'room-dungeon'; s.ambient = '#b9b2c4'; }
  else { place.scene ??= landscape(place); const { gloom, ...land } = place.scene; Object.assign(s, { sky: SKY[sky], ...land }); if (gloom && sky === 'day') s.ambient = gloom;
    // Somebody is home after dark.
    if (sky !== 'day') for (const f of land.far.filter(f => f.home)) lamps.push({ x: f.x, y: Math.round(f.y - f.h * 0.3), r: 170, id: 'home' }); }
  s.haze = HAZE[sky] || '#223'; s.wade = !!own.wade;
  for (const d of own.decor || []) { pieces.push({ ...d, id: `decor-${pieces.length}`, wall: d.wall !== false }); lit(d.pic, d.x, d.y, d.h); }

  /* Ways out */
  const ways = place.exits; ways.forEach((e, i) => {
    const def = own.exits?.[e.id], hit = def || WAYS.map(([re, pic, h]) => re.test(low(e.name)) && { pic, h }).find(Boolean); if (!hit) return;
    if (!def && outside && !/arch|tunnel/.test(hit.pic)) return;                       // no doors standing alone in a field
    const spot = e.spot || { x: def?.x ?? Math.round((i + 1) * 1920 / (ways.length + 1)), y: def?.y ?? (hit.pic === 'grate' ? 1010 : hit.pic === 'block' ? 650 : outside ? 880 : WALL) }; if (!e.spot) e.spot = spot;
    const open = !e.blocked, pic = open && OPENS[hit.pic] ? OPENS[hit.pic] : hit.pic, h = hit.h || 430; taken.push({ x: spot.x, w: h * (hit.pic === 'grate' ? 1.8 : 0.95), way: true });
    pieces.push({ id: `way-${e.id}`, pic, x: spot.x, y: spot.y, h, wall: hit.pic !== 'grate', beyond: def?.beyond || 'dark', name: e.name, soft: hit.pic === 'block' });
    if (def?.behind && !open) pieces.push({ id: `shut-${e.id}`, ...def.behind, x: spot.x, y: spot.y, wall: true, z: 29, beyond: 'dark' });
    if (hit.pic === 'arch-warm') lamps.push({ x: spot.x, y: spot.y - 170, r: 330, id: 'warm' });
  });

  /* Things */
  const table = () => pieces.find(p => /table$/.test(p.pic)); let small = 0;
  const seen = place.things.map(t => { const def = (own.things || []).find(d => new RegExp(d.match, 'i').test(t.name)), p = pieceOf(t); return def?.pic === null || (!def && !p) || (def && !def.pic && !p) ? null : { t, def, p: { ...(p || { h: 120, where: 'floor' }), ...(def?.pic ? { pic: def.pic } : {}), ...(def?.h ? { h: def.h } : {}) } }; }).filter(Boolean).slice(0, 11);
  seen.sort((a, b) => (a.p.where === 'small') - (b.p.where === 'small'));               // tables before what lies on them
  for (const { t, def, p } of seen) {
    const wide = p.h * (/table|bench|bed|cart/.test(p.pic) ? 1.5 : 1.05), moved = def?.aside && ways.some(e => e.id === def.aside.when && !e.blocked);
    if (moved && !t.spot?.aside) t.spot = { x: def.aside.x, y: def.y, aside: true };
    if (!t.spot) {
      const near = table();
      if (def?.x !== undefined) t.spot = { x: def.x, y: def.y };
      else if (p.where === 'small' && near && small < 3 && !SHOVED.test(low(t.now))) t.spot = { on: near.id, dx: Math.round(near.h * (-0.42 + 0.34 * small++)) };
      else if (p.where === 'wall') t.spot = { x: free(BACK, wide, taken), y: 590 };
      else if (p.where === 'back') t.spot = { x: free(BACK, wide, taken), y: WALL + 16 };
      else { const x = free(ROW, wide, taken.filter(k => !k.way)); t.spot = p.where === 'small' ? { x: x + seed(t.name) % 60 - 30, y: 960 + seed(t.name) % 80 } : { x, y: (s.water ? 945 : 880) + seed(t.name) % (s.water ? 35 : 60) }; }
    }
    const under = t.spot.on && pieces.find(q => q.id === t.spot.on), x = under ? under.x + t.spot.dx : t.spot.x ?? 960, y = under ? under.y - under.h * 0.86 : t.spot.y ?? 960;
    if (!under) taken.push({ x, w: wide });
    pieces.push({ id: t.id, pic: p.pic, x, y: Math.round(y), h: p.h, wall: p.where === 'wall' || p.where === 'back' || !!def?.wall, on: !!under, z: under ? under.y + 1 : undefined, name: t.name });
    lit(p.pic, x, y, p.h, !OUT.test(low(t.now)));
  }

  /* People. The hero stands left of the middle and looks right. */
  const cast = set.people || {}, tall = { boy: 375, girl: 375, cook: 390, nightguard: 415, captain: 435, thief: 415 }, stand = own.stand || [1010, 1270, 1500, 1720, 860], hero = own.hero ?? 640, people = [], used = [];
  const figure = (id, who, pose, x, o = {}) => { const pic = /^guard-/.test(who) ? who : `${who}-${who === 'captain' && pose === 'startled' ? 'sword' : pose || 'stand'}`; people.push({ id, pic, x, y: 1036 + (seed(id) % 3) * 8, h: tall[who] || (who === 'guard-spear' ? 440 : 410), flip: x < hero + 60 && id !== 'hero' ? true : id === 'hero', ...o }); };
  if (!own.noHero) figure('hero', w.hero?.who === 'girl' ? 'girl' : 'boy', w.pose, hero, { down: !!w.dead });
  for (const p of here) {
    if ((own.hide || []).includes(p.id) && !p.with) continue;
    const who = cast[p.id] || (/\bcaptain\b/i.test(p.name) ? 'captain' : /\b(guard|soldier|watchman|sentry|guardsman)\b/i.test(p.name) ? ['guard-spear', 'guard-lantern', 'guard-young'][seed(p.id) % 3] : null); if (!who) continue;
    if (p.spot?.at !== place.id || used.includes(p.spot.x)) p.spot = { at: place.id, x: (p.with ? own.party || [hero - 170, hero + 190, hero - 330] : []).concat(stand, [380, 200]).find(x => !used.includes(x)) ?? 1400 };
    used.push(p.spot.x); figure(p.id, who, p.state === 'ok' || !p.state ? p.pose : 'stand', p.spot.x, { name: p.name, down: !!p.state && p.state !== 'ok', still: p.state === 'dead' });
  }
  return { ...s, pieces, lamps: lamps.slice(0, 7), people };
}

// Something shoved stays shoved.
export function nudge(t) { if (t.spot && !t.spot.on && !t.spot.aside && SHOVED.test(low(t.now))) t.spot = { ...t.spot, x: Math.max(120, Math.min(1800, (t.spot.x ?? 960) + (seed(t.name + t.now) % 2 ? 190 : -190))) }; else if (t.spot?.on && SHOVED.test(low(t.now))) delete t.spot; }
// How someone holds themselves after a page: startled, talking or just standing.
export function poseOf(story, name, fear) {
  if (fear >= 2) return 'startled'; const n = String(name).replace(/^(the|a|an) /i, '').split(' ')[0].replace(/[^\p{L}'-]/gu, ''); if (n.length < 3) return 'stand';
  return new RegExp(`["”][^"“”]{0,45}\\b${n}\\b|\\b${n}\\b[^."“”]{0,70}["“]`, 'i').test(story) ? 'talk' : 'stand';
}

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
import { isWoman, LOOKS } from './mathemagics-core.js';
const WALL = 822;
const seed = t => { let h = 2166136261; for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const roll = t => { let n = seed(t) || 1; return () => (n = (Math.imul(n, 48271) >>> 0) % 2147483647) / 2147483647; };
const low = s => String(s || '').toLowerCase();

/* ── Which piece is it? The first line that fits ────────────── */
// [ words, piece, height, where: floor | small | wall | none ]
const THINGS = [
  [/\b(roast|roasted) \w+|\bjoint of meat\b/, 'roast', 66, 'small'], [/\b(mug|tankard|ale cup)\b/, 'mug', 52, 'small'], [/\b(soup|stew|porridge|broth)$|\bbowl of (soup|stew|porridge|broth)\b/, 'soup-bowl', 56, 'small'], [/\bcheese\b/, 'cheese', 60, 'small'], [/\b(pie|tart|pasty)$/, 'pie', 52, 'small'], [/\b(apples?|bowl of fruit)$/, 'apples', 74, 'small'], [/\b(carrots|turnips|radishes)$/, 'carrots', 84, 'small'], [/\bloaf( of [\w -]*bread)?$/, 'bread', 56, 'small'],
  [/\bfruit (stall|stand)\b/, 'stall-fruit', 390, 'back'], [/\b(cloth|weaver'?s|silk) (stall|stand)\b/, 'stall-cloth', 390, 'back'], [/\bfish (stall|stand)\b/, 'stall-fish', 390, 'back'], [/\b(stall|booth)$/, 'stall-empty', 390, 'back'], [/\b(carpets|rugs|rolls of cloth|bolts of cloth)$/, 'rugs', 235, 'floor'], [/\bcages?$/, 'cages', 250, 'floor'], [/\b(crates?|boxes) of (vegetables|cabbages?|onions|potatoes|turnips)\b|\bvegetables$/, 'vegetables', 235, 'floor'], [/\b(abacus|counting frame)\b/, 'abacus', 96, 'small'],
  [/\b(round|wooden) shield\b/, 'shield-round', 140, 'floor'], [/\bshield$/, 'shield-steel', 155, 'floor'], [/\b(leather (armor|jerkin|vest)|armor)$/, 'leather-armor', 160, 'floor'], [/\bchain ?mail\b|\bmail shirt\b|\bhauberk\b/, 'mail', 160, 'floor'], [/\b(helmet|helm)$/, 'helmet', 82, 'small'], [/\bboots$/, 'boots', 86, 'small'], [/\b(gloves|gauntlets)$/, 'gloves', 56, 'small'], [/\b(cloak|cape)$/, 'cloak', 200, 'floor'],
  [/\banvil\b/, 'anvil', 175, 'floor'], [/\b(forge|furnace|kiln)$/, 'forge-fire', 460, 'back'], [/\bbellows\b/, 'bellows', 195, 'floor'], [/\bgrindstone\b/, 'grindstone', 235, 'floor'], [/\btrough$/, 'trough', 145, 'floor'], [/\b(mine|ore) ?cart\b/, 'mine-cart', 235, 'floor'], [/\bpick ?axe\b|\bpick$/, 'pickaxe', 120, 'small'], [/\b(hammer|tongs|smith'?s tools)$/, 'smith-tools', 105, 'small'],
  [/\b(desk|writing table)$/, 'desk', 235, 'floor'], [/\btelescope\b|\bspyglass on a stand\b/, 'telescope', 255, 'floor'], [/\bglobe\b/, 'globe', 190, 'floor'], [/\b(shelf|rack|row) of (bottles|potions|vials)\b/, 'potion-shelf', 240, 'wall'], [/\b(open|great|huge) book\b|\blectern\b|\bbook ?stand\b/, 'book-stand', 230, 'floor'], [/\bbubbling (pot|cauldron)\b|\bcauldron$/, 'cauldron', 205, 'floor'], [/\bhourglass\b/, 'hourglass', 100, 'small'], [/\b(balance|brass|weighing|merchant'?s)? ?scales?$/, 'scales', 115, 'small'],
  [/\bcracked (\w+ )?(gem|jewel|crystal|stone)\b/, 'gem-cracked', 46, 'small'], [/\b(red|glowing|crimson) (\w+ )?(gem|jewel|crystal)\b|\bruby\b/, 'gem-red', 52, 'small'], [/\bgreen (\w+ )?(gem|jewel|crystal)\b|\bemerald\b/, 'gem-green', 46, 'small'], [/\b(gem|jewel|sapphire)\b/, 'gem-blue', 44, 'small'], [/\b(pile|heap|hoard) of (gold|treasure|coins)\b/, 'gold-pile', 120, 'floor'], [/\b(gold|golden|silver) (cup|goblet)\b|\bchalice\b/, 'gold-cup', 72, 'small'], [/(?<!key )\b(gold|silver|jeweled|signet|wedding|finger|brass) ring$/, 'ring', 36, 'small'], [/\b(map|chart)$/, 'map', 48, 'small'],
  [/\b(knife|dagger)$/, 'knife', 82, 'small'], [/\bshort sword\b/, 'short-sword', 135, 'small'], [/\bsword$|(?<!\b(plough|plow|saw|shear|oar|scythe) )\bblade$/, 'long-sword', 150, 'small'], [/\b(long|short|hunting )?bow$/, 'bow', 160, 'small'], [/\b(quiver|arrows)\b/, 'quiver', 130, 'small'], [/\bstaff$/, 'staff', 200, 'small'], [/(?<!pick)\b(axe|hatchet)$/, 'axe', 120, 'small'], [/\b(spear|pike|halberd)$/, 'spear', 215, 'small'],
  // Animals. They breathe.
  [/\b(squirrel)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'squirrel', 62, 'floor'], [/\b(rats?|mouse)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'rat', 44, 'floor'], [/\b(cat|kitten|tomcat)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'cat', 88, 'floor'], [/\b(crow|raven|rook|jackdaw)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'crow', 80, 'floor'], [/\b(rabbit|hare)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'rabbit', 74, 'floor'], [/\b(hedgehog)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'hedgehog', 48, 'floor'], [/\b(chicken|hen|rooster)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'chicken', 84, 'floor'], [/\b(horse|mare|pony|stallion|gelding|nag)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'horse', 470, 'floor'], [/\b(deer|stag|doe|hart)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'deer', 430, 'floor'], [/\b(hound|wolfhound|dog)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'wolfhound', 265, 'floor'], [/\b(cow|ox|bull)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'cow', 350, 'floor'], [/\b(donkey|mule|ass)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'donkey', 345, 'floor'], [/\b(bear)( (by|on|in|under|at|near|beside|behind|with|asleep|curled|tied|tethered)\b.*)?$/, 'bear', 340, 'floor'], [/\b(honey)?bees?( swarm)?$|\bswarm of bees\b/, 'bees', 185, 'air'],
  [/\b(shop|gate|inn|hanging|swinging|tavern)[ -]sign\b|\bsignboard\b/, 'shop-sign', 290, 'floor'], [/\b(signpost|sign ?post|crossroads sign|sign)\b/, 'signpost', 280, 'floor'],
  [/\b(door|gate|portcullis|grille|grate|trapdoor|bar across)\b/, null],            // drawn as ways out
  [/\bkey ?ring|ring of keys|keys\b/, 'key-ring', 52, 'small'], [/\bkey\b/, 'key', 46, 'small'], [/\b(winch|windlass)\b/, 'winch', 240, 'floor'],
  [/\b(coins?|money|gold pieces)\b/, 'coins', 44, 'small'], [/\brope\b/, 'rope', 62, 'small'], [/\b(letter|note|envelope|scroll)\b/, 'letter', 40, 'small'], [/\bspoon\b/, 'spoon', 48, 'small'], [/\bnail\b/, 'nail', 40, 'small'],
  [/\b(tin cup|cup|goblet)\b/, 'tin-cup', 44, 'small'], [/\b(flour|bread|dough|kitchen) table\b/, 'flour-table', 225, 'floor'], [/\bcard table\b/, 'card-table', 210, 'floor'], [/\btable\b/, 'round-table', 215, 'floor'], [/\brocking ?chair\b/, 'rocking-chair', 225, 'floor'], [/\b(chair|armchair)$/, 'chair', 225, 'floor'], [/\b(wardrobe|cupboard|armoire|dresser)$/, 'wardrobe', 430, 'back'], [/\b(book ?case|book ?shelf|shelf of books)\b/, 'bookcase', 430, 'back'], [/\bcounter$/, 'counter', 205, 'floor'], [/\bstool\b/, 'stool', 135, 'floor'], [/\bbench$/, 'plain-bench', 110, 'floor'], [/\bbench\b/, 'bench', 125, 'floor'],
  [/\b(straw (bed|mattress)|pallet|cot|heap of (damp )?straw|pile of straw)\b/, 'straw-bed', 150, 'floor'], [/\bbed$/, 'bed', 280, 'back'], [/\b(shackles?|manacles?|fetters)\b|\bchains?\b.*\bwall\b|\bwall chains?\b|^(an? |the )?((iron|rusty|rusted|heavy|old) )*chains$/, 'chains', 190, 'wall'], [/\b(weapon|sword|empty)? ?rack\b/, 'rack', 230, 'floor'], [/\bsoup cart\b/, 'soup-cart', 235, 'floor'],
  [/\b(hearth|fireplace)\b/, 'hearth', 500, 'back'], [/\b(copper|hanging)( \w+)? (pots?|pans?)\b/, 'copper-pots', 185, 'wall'], [/\b(loaf|loaves|bread)\b/, 'loaves', 78, 'small'], [/\b(sack|bag)\b/, 'flour-sack', 135, 'floor'],
  [/\b(shelf|shelves)\b|\bjars\b/, 'jar-shelf', 230, 'wall'], [/\b(butcher|chopping) ?block\b/, 'butcher-block', 160, 'floor'], [/\b(milk pail|pail of milk|churn)\b/, 'milk-pail', 105, 'floor'], [/\b(bucket|pail)\b/, 'bucket', 100, 'floor'],
  [/\b(keg|cask)\b/, 'keg', 130, 'floor'], [/\bbarrel\b/, 'barrel', 165, 'floor'], [/\b(crate|box)\b/, 'crate', 125, 'floor'], [/\b(chest|strongbox)\b/, 'chest', 125, 'floor'], [/\bbasket\b/, 'basket', 100, 'floor'], [/\b(jug|pitcher|clay pot|urn)\b/, 'jug', 92, 'floor'],
  [/\btorch\b/, 'torch', 185, 'wall'], [/\b(brazier)\b/, 'brazier', 195, 'floor'], [/\b(campfire|fire pit|bonfire)\b/, 'campfire', 130, 'floor'], [/\bcandle\b/, 'candle', 64, 'small'], [/\boil lamp\b/, 'oil-lamp', 58, 'small'], [/\blantern\b/, 'lantern', 88, 'small'], [/\bladder\b/, 'ladder', 420, 'back'],
  [/\bhay ?(cart|wagon)\b|\bhay on a cart\b/, 'hay-cart', 260, 'floor'], [/\b(covered wagon|wagon|caravan)$/, 'wagon', 320, 'floor'], [/\bwheelbarrow\b/, 'wheelbarrow', 135, 'floor'], [/\b(hand ?)?cart( (of|full|loaded|piled)\b.*)?$/, 'cart', 205, 'floor'],
  [/\b(sailboat|sailing boat|fishing boat)\b/, 'sailboat', 420, 'back'], [/\b(rowboat|row boat|boat|skiff|dinghy|punt)$/, 'rowboat', 130, 'floor'], [/\braft\b/, 'raft', 100, 'floor'],
  [/\btents?$|\bpavilion\b/, 'tent', 330, 'back'], [/\b(bedroll|blanket roll|rolled blankets?)\b/, 'bedroll', 85, 'floor'], [/\b(cook(ing)? ?pot|stew ?pot|cauldron|kettle)\b/, 'cook-pot', 240, 'floor'], [/\blog (seat|bench)\b/, 'log-seat', 95, 'floor'],
  [/\b(bee ?)?hives?$|\bskep\b/, 'beehive', 165, 'floor'], [/\bsmok(er|ing tin)\b/, 'smoker', 205, 'floor'], [/\bhoney( jar)?$/, 'honey', 66, 'small'], [/\btea ?pot\b/, 'teapot', 66, 'small'],
  [/\bwell$/, 'well', 330, 'back'], [/^(?!.*plank).*\bfence$/, 'fence', 150, 'floor'], [/\bhedge$/, 'hedge', 160, 'floor'], [/\b(garden|low|dry|field|stone) wall$/, 'stone-wall', 150, 'floor'], [/\bmilestone\b/, 'milestone', 130, 'floor'], [/\bscarecrow\b/, 'scarecrow', 300, 'floor'], [/\b(flag|flagpole|banner)$/, 'flag', 400, 'back'],
  [/\bstatue$/, 'ruin-statue', 150, 'floor'], [/\baltar$/, 'altar', 190, 'floor'], [/\b(columns?|pillars?)$/, 'ruin-columns', 330, 'back'], [/\b(hen ?house|chicken coop|coop)$/, 'coop', 280, 'back'],
  [/\b(firewood|cordwood|stacked logs|wood ?pile)\b/, 'firewood', 130, 'floor'], [/\bstump\b/, 'stump', 130, 'floor'], [/\bdriftwood\b/, 'driftwood', 130, 'floor'], [/\b(fallen |hollow |mossy |rotten )?log\b/, 'log', 125, 'floor'], [/\b(branch|bough)\b/, 'branch', 135, 'floor'], [/\b(leaves|leaf pile)\b/, 'leaves', 110, 'floor'],
  [/\b(mushrooms?|toadstools?)\b/, 'mushrooms', 105, 'floor'], [/\b(wild)?(flowers?|blossoms)\b/, 'flowers', 120, 'floor'], [/\b(berry|berries)\b/, 'berry-bush', 160, 'floor'], [/\b(bush|shrub)\b/, 'bush', 150, 'floor'], [/\bferns?\b/, 'ferns', 140, 'floor'], [/\b(thorns?|brambles?|briars?)\b/, 'thorns', 165, 'floor'], [/\b(reeds?|rushes)\b/, 'reeds', 175, 'floor'],
  [/\b(apple|fruit) tree\b/, 'apple-tree', 480, 'back'], [/\b(pine|fir|spruce) tree$|^(an? |the )?([\w-]+ )?(pine|fir|spruce)$/, 'pine', 600, 'back'], [/\bwillow tree$|^(an? |the )?([\w-]+ )?willow$/, 'willow', 560, 'back'], [/\bbirch tree$|^(an? |the )?([\w-]+ )?birch$/, 'birch', 590, 'back'], [/\bdead tree\b/, 'dead-tree', 540, 'back'], [/\btree$|^(an? |the )?([\w-]+ )?oak$/, 'oak', 590, 'back'],
  [/\b(standing stone|menhir)\b/, 'standing-stone', 260, 'floor'], [/\b(boulder|rock)$/, 'boulder', 200, 'floor'], [/\b(pebbles|river stones)\b/, 'pebbles', 62, 'small'], [/\bflat (stone|rock)\b/, 'flat-stone', 70, 'floor'], [/\b(rocks|stones|rubble)$/, 'rock-pile', 115, 'floor'],
];
const BEASTS = new Set(['squirrel', 'rat', 'cat', 'crow', 'rabbit', 'hedgehog', 'chicken', 'horse', 'deer', 'wolfhound', 'cow', 'donkey', 'bear', 'bees']);
const FLAT = new Set(['knife', 'short-sword', 'long-sword', 'bow', 'staff', 'axe', 'spear', 'smith-tools', 'pickaxe']);      // lying down, not standing on their points
const LAMP = { 'forge-fire': [0.8, 380], torch: [0.18, 300], hearth: [0.72, 420], brazier: [0.25, 280], campfire: [0.45, 280], candle: [0.2, 150], 'oil-lamp': [0.2, 130], lantern: [0.6, 210], 'lantern-hanging': [0.75, 260] };
const OUT = /\b(out|doused|unlit|dead|snuffed|cold|empty|broken)\b/, GONE = /\b(smashed|shattered|destroyed|in pieces|burned up|burnt up|in splinters|fled|flew off|flown|ran off|bolted|scurried off|dead)\b/, SHOVED = /\b(shoved|pushed|slid|dragged|moved|aside|sideways|knocked|toppled|tipped|kicked|rolled|swung)\b/;
const WHERE = /(,| (on|under|from|beside|behind|near|wedged|hanging|hung|leaning|swinging|dangling|overlooked|used|tied|half-buried|as big)\b).*$/;
export function pieceOf(t) {
  const n = low(t.name), head = /\bchains?\b.*\bwall\b|\bhay on a cart\b/.test(n) ? n : n.replace(WHERE, ''), hit = THINGS.find(([w]) => w.test(head)); if (!hit || !hit[1] || GONE.test(low(t.now))) return null;
  let [, pic, h, where] = hit; if (pic === 'chest' && /\bopen/.test(low(t.now))) { pic = 'chest-open'; h = 155; } if (pic === 'torch' && OUT.test(low(t.now))) pic = 'torch-out';
  return { pic, h, where };
}
// Shut and open versions of the same way out are the same size.
const OPENS = { 'door-oak': 'door-oak-open', 'door-iron': 'door-iron-open', 'door-cell': 'door-cell-open', portcullis: 'portcullis-open', grate: 'grate-open', block: 'block-open', 'gate-wood': 'gate-wood-open', 'gate-castle': 'gate-castle-open' };
// Ways out in the open air. Only the start of the name counts: "a path to the old bridge" is a path.
const OPENAIR = [[/\b(gap|hole|break)\b.*\bhedge/, 'hedge-gap', 290], [/bridge\b/, 'bridge-wood', 205], [/\b(castle|city|town|king'?s|palace|fort|stone) gates?\b/, 'gate-castle', 470], [/\bgates?\b/, 'gate-wood', 340], [/\b(cave|cavern)\b/, 'cave', 370], [/\b(tunnel|drain|culvert|sewer)\b/, 'tunnel', 400], [/\barch(way)?\b/, 'ruin-arch', 410], [/\b(steps|stairs|stairway)\b/, 'ruin-stairs', 290]];
function openAir(e) {
  const n = low(e.name), back = /^back to /.test(n), hit = OPENAIR.find(([re]) => re.test(back ? n : n.split(/ (?:to|toward|towards|past|near|above|below|beyond|by) /)[0])); if (!hit || (back && !/cave|tunnel/.test(hit[1]))) return null;
  let [, pic, h] = hit; if (pic === 'bridge-wood') pic = e.blocked && /\b(broken|collapsed|gone|washed|fallen|smashed|missing)\b/.test(low(e.blocked) + n) ? 'bridge-broken' : /\brope\b/.test(n) ? 'bridge-rope' : /\bstone\b/.test(n) ? 'bridge-stone' : pic;
  return { pic, h };
}
const WAYS = [[/\bportcullis|iron gate\b/, 'portcullis', 460], [/\b(cell door|barred door|bars)\b/, 'door-cell', 430], [/\b(iron|banded|heavy) door\b/, 'door-iron', 430], [/\b(door|gate)\b/, 'door-oak', 430], [/\b(grate|trapdoor|hatch)\b/, 'grate', 130], [/\b(loose stone|gap|hole|crack|breach)\b/, 'block', 170],
  [/\b(stairs?|steps|stairway)\b.*\bdown\b|\bdown\b.*\b(stairs?|steps)\b|\bcellar\b/, 'stairs-down', 380], [/\b(stairs?|steps|stairway)\b/, 'stairs-up', 400], [/\b(tunnel|drain|pipe|sewer)\b/, 'tunnel', 400], [/\bladder\b/, 'ladder', 440], [/\b(warm|bright|lit)\b.*\b(doorway|arch|passage)\b/, 'arch-warm', 430], [/\b(arch|archway|doorway|passage|corridor|hall|cave|mouth|opening)\b/, 'arch-dark', 430]];

/* ── Places nobody arranged by hand ─────────────────────────── */
const PAINTED = { bridge: 'bridge', rooftops: 'rooftops', temple: 'temple' }, INSIDE = { crystal: 'crystal', cell: null };
// Rooms: wall pieces first, then what stands on the floor. [piece, height, where, how likely]
const ROOMS = {
  cottage: { back: [['hearth', 400], ['wardrobe', 420, 0.6], ['bookcase', 400, 0.35], ['bed', 285, 0.8]], wall: [['window-cottage', 215], ['window-cottage', 215, 0.6], ['jar-shelf', 215, 0.5]], floor: [['round-table', 210], ['chair', 225, 0.8], ['rocking-chair', 225, 0.6]] },
  tavern:  { back: [['hearth', 440]], wall: [['window-shuttered', 215], ['jar-shelf', 225], ['window-shuttered', 215, 0.6]], floor: [['counter', 215], ['round-table', 215], ['chair', 225], ['barrel', 165], ['round-table', 215, 0.6], ['plain-bench', 110, 0.6]] },
  shop:    { back: [['wardrobe', 420, 0.5], ['bookcase', 410, 0.4]], wall: [['jar-shelf', 235], ['window-cottage', 225], ['jar-shelf', 235, 0.8]], floor: [['counter', 215], ['barrel', 160, 0.7], ['vegetables', 215, 0.6], ['crate', 130, 0.6], ['rugs', 200, 0.5], ['basket', 100, 0.5]] },
  tower:   { back: [['bookcase', 430], ['bookcase', 430, 0.5]], wall: [['window-round', 225], ['potion-shelf', 235, 0.7], ['arrow-slit', 260, 0.7], ['torch', 185]], floor: [['desk', 240], ['book-stand', 235, 0.7], ['telescope', 260, 0.7], ['globe', 190, 0.6], ['chair', 225, 0.6], ['chest', 130, 0.5]], cold: true },
  forge:   { room: 'tower', back: [['forge-fire', 470]], wall: [['window-shuttered', 215], ['shield-round', 150, 0.7]], floor: [['anvil', 175], ['bellows', 200], ['grindstone', 235, 0.8], ['trough', 150, 0.8], ['barrel', 160, 0.5]], tint: '#cbb6a6' },
  hall:    { back: [], wall: [['window-arched', 330], ['window-arched', 330], ['window-arched', 330, 0.7], ['torch', 185], ['shield-steel', 160], ['shield-round', 150, 0.7]], floor: [['plain-bench', 110], ['plain-bench', 110, 0.5], ['brazier', 200]] },
  cave:    { back: [], wall: [], floor: [['boulder', 210], ['sharp-rocks', 190], ['rock-pile', 115], ['mushrooms', 105, 0.7], ['boulder-mossy', 180, 0.6]], rock: true },
  mine:    { back: [], wall: [['torch', 185], ['torch', 185]], floor: [['mine-cart', 235, 0.8], ['rock-pile', 115], ['crate', 125], ['keg', 125, 0.6], ['sharp-rocks', 180, 0.6], ['bucket', 100, 0.6]], rock: true },
};
const INDOOR = { day: '#f4eadb', evening: '#dcb394', night: '#a99cae', storm: '#b9b6c0' }, SLIM = { chair: 0.6, 'rocking-chair': 0.8, bookcase: 0.75, wardrobe: 0.78, hearth: 0.92, 'window-arched': 0.72, 'arrow-slit': 0.5, torch: 0.5, 'plain-bench': 2, counter: 1.45, desk: 1.1, 'forge-fire': 0.8, trough: 1.6, bellows: 1.25, anvil: 1.15, barrel: 0.8 };
function furnish(place, taken) {
  const r = roll(place.id + place.name), R = ROOMS[place.art], there = new Set(place.things.map(t => pieceOf(t)?.pic).filter(Boolean)), out = [], floor = [];
  const spot = (xs, w, busy) => xs.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(v => v[1]).find(x => !clash(x, w, busy));
  const add = (list, xs, busy, y, where) => { for (const [pic, h, odds = 1] of list) { const lucky = r() < odds, w = h * (SLIM[pic] || 1.05) + 26, x = spot(xs, w, busy); if (!lucky || there.has(pic) || x === undefined) continue; busy.push({ x, w }); out.push({ pic, x, y: y(h), h, wall: where !== 'floor' }); } };
  const every = Array.from({ length: 24 }, (_, i) => 130 + i * 72); add(R.back, every, taken, () => WALL + 14, 'back'); add(R.wall, every, taken, h => 330 + Math.round(h / 1.15), 'wall');
  add(R.floor, [230, 390, 860, 1060, 1240, 1430, 1610, 1780], floor, h => 905 + Math.round(r() * 45) + (h < 140 ? 20 : 0), 'floor'); return out;
}
const SKY = { day: 'sky-day', evening: 'sky-evening', night: 'sky-night', storm: 'sky-storm' };
const AMBIENT = { day: '#ffffff', evening: '#eab596', night: '#7c90d6', storm: '#95a3bd' }, HAZE = { day: '#a9cdf0', evening: '#d98a55', night: '#24407f', storm: '#33495f' };
// Sky, mountains, trees, houses, water and ground: different for every place, but always
// the same for one place. far: the backdrop. front: standing on the ground, behind everyone.
const GREEN = ['oak', 'birch', 'willow', 'young-tree', 'twisted-tree', 'pine', 'pine-short', 'apple-tree'], SICK = ['dead-tree', 'rotten-oak', 'vine-tree', 'broken-tree', 'hollow-tree', 'thorn-tree'];
// What the words of a place name, the picture shows.
const NAMED = [[/\b(church|chapel|steeple|bell tower)\b/, 'chapel'], [/\b(inn|tavern|alehouse)\b/, 'inn'], [/\b(bakery|bakehouse|baker'?s)\b/, 'bakery'], [/\b(forge|smithy|blacksmith'?s?)\b/, 'smithy'], [/\bwindmill\b/, 'windmill'], [/\b(watermill|water mill|mill ?wheel|mill-?house|the mill)\b/, 'watermill'], [/\b(shop|store|market|merchant'?s)\b/, 'store'], [/\bbarn\b/, 'barn']];
const LAND = {
  wood:      { ground: 'ground-forest', back: ['far-forest'], low: ['hill', 'hills'], trees: [GREEN, 7], feet: ['bush', 'ferns', 'mushrooms', 'log-mossy', 'stump', 'berry-bush', 'flowers'], edge: ['branch-left', 'branch-right', 'bushes'], fall: 0.2 },
  heartwood: { ground: 'ground-forest', back: ['far-forest'], low: ['hill-rocky'], trees: [SICK, 7], feet: ['thorns', 'mushrooms', 'stump', 'log', 'sharp-rocks', 'thorns'], props: [['ruin-columns', 'ruin-arch', 'ruin-wall', 'ruin-statue', 'altar'], 1, 0.4], edge: ['vines-left', 'vines-right'], gloom: '#a9b39a' },
  village:   { ground: 'ground-road', back: ['far-forest', 'hills'], low: ['hill', 'hills'], houses: 4, trees: [['oak', 'apple-tree', 'birch', 'young-tree'], 3], feet: ['flowers', 'bush', 'flowers', 'berry-bush'], props: [['well', 'hay-cart', 'fence', 'stone-wall', 'signpost', 'wheelbarrow', 'coop', 'scarecrow', 'hedge', 'stall-fruit', 'vegetables'], 2], edge: ['branch-right'], sight: 'far-windmill', fall: 0.15 },
  city:      { ground: 'ground-cobble', back: ['hills'], low: ['hills'], houses: 4, kinds: ['town-house', 'tall-house', 'inn', 'bakery', 'smithy', 'store', 'town-house', 'cottage-stone'], props: [['stall-fruit', 'stall-cloth', 'stall-fish', 'well', 'vegetables', 'rugs', 'cages', 'shop-sign', 'signpost'], 3], sight: ['far-castle', 'far-tower'] },
  road:      { ground: 'ground-road', tall: 1, low: ['hill', 'hills', 'mountain-green'], trees: [['oak', 'birch', 'pine', 'young-tree'], 3], feet: ['tall-grass', 'rock-pile', 'bush', 'flowers', 'standing-stone'], props: [['signpost', 'milestone', 'fence', 'stone-wall', 'hedge', 'wagon'], 1], edge: ['grass-left', 'grass-right'], sight: ['far-castle', 'far-city', 'far-tower', 'far-village'] },
  river:     { ground: 'ground-grass', water: ['river', 'river', 'lake'], tall: 2, low: ['mountain-green', 'hills', 'far-forest'], near: ['reeds', 'cattails', 'boulder-mossy', 'driftwood', 'ferns', 'rowboat'], edge: ['branch-left', 'grass-right'] },
  marsh:     { ground: 'ground-marsh', back: ['far-forest'], low: ['hill'], trees: [['willow', 'willow', 'dead-tree', 'twisted-tree'], 4], feet: ['reeds', 'cattails', 'marsh-stump', 'lily-pads', 'reeds', 'cattails'], edge: ['vines-left', 'grass-right'], gloom: '#d3dfc9' },
  foothills: { ground: 'ground-rock', tall: 3, low: ['ridge', 'hill-rocky', 'mountain-green'], trees: [['pine', 'pine-short', 'pine'], 3], feet: ['boulder', 'sharp-rocks', 'rock-pile', 'standing-stone', 'tall-grass'], props: [['ruin-columns', 'ruin-arch', 'ruin-wall', 'ruin-stairs'], 1, 0.35], edge: ['bushes'] },
  fort:      { ground: 'ground-road', low: ['hill-rocky', 'hills'], walls: [['castle-wall', 240, 440], ['castle-wall', 1010, 440], ['castle-wall', 1480, 440], ['tower', 1810, 700], ['gatehouse', 640, 660]], feet: ['rock-pile', 'tall-grass'], props: [['crate', 'barrel', 'wagon'], 1] },
  field:     { ground: 'ground-grass', back: ['hills'], low: ['hill', 'hills'], trees: [['oak', 'apple-tree', 'young-tree'], 2], feet: ['tall-grass', 'flowers', 'tall-grass'], props: [['scarecrow', 'hay-cart', 'fence', 'stone-wall', 'hedge'], 2], edge: ['grass-left', 'grass-right'], sight: ['far-windmill', 'far-village'], fall: 0.15 },
  camp:      { ground: 'ground-forest', back: ['far-forest'], low: ['hill'], trees: [GREEN, 5], walls: [['tent', 420, 300], ['tent', 1540, 290]], feet: ['ferns', 'log-mossy', 'stump', 'bush'], edge: ['branch-left', 'bushes'] },
  shore:     { ground: 'ground-sand', water: ['sea'], trees: [['palm'], 1], near: ['driftwood', 'seaweed', 'rock-pile', 'pebbles', 'boulder', 'rowboat'], sail: true, edge: ['grass-left'] },
};
const HOUSES = ['cottage-thatched', 'cottage-stone', 'cottage-crooked', 'hut', 'tall-house', 'inn', 'bakery', 'smithy', 'store', 'town-house', 'barn'], TALL = { 'stall-fruit': 330, 'stall-cloth': 330, 'stall-fish': 330, vegetables: 200, rugs: 190, cages: 210, 'shop-sign': 280, inn: 430, bakery: 420, smithy: 390, store: 430, 'town-house': 560, chapel: 550, barn: 430, windmill: 520, watermill: 430, well: 270, 'hay-cart': 240, coop: 250, wagon: 290, wheelbarrow: 125, signpost: 265, milestone: 125, scarecrow: 275, fence: 130, 'stone-wall': 135, hedge: 145,
  'ruin-columns': 330, 'ruin-arch': 390, 'ruin-wall': 290, 'ruin-statue': 150, altar: 175, 'ruin-stairs': 270, rowboat: 125, sailboat: 260, 'far-forest': 200, 'far-castle': 330, 'far-city': 260, 'far-tower': 330, 'far-village': 190, 'far-windmill': 300, oak: 600, willow: 570, birch: 600, pine: 620, 'pine-short': 440, 'young-tree': 420, 'apple-tree': 480, 'twisted-tree': 560, palm: 560, 'red-tree': 560, 'gold-tree': 560,
  'cottage-thatched': 390, 'cottage-stone': 400, 'cottage-crooked': 410, hut: 350, 'tall-house': 520, bush: 150, 'berry-bush': 160, ferns: 140, mushrooms: 105, log: 120, 'log-mossy': 115, stump: 125, flowers: 120, thorns: 170, 'sharp-rocks': 190, 'rock-pile': 110, 'standing-stone': 260, 'tall-grass': 150, reeds: 175, cattails: 190, 'marsh-stump': 200, 'lily-pads': 70, boulder: 210, 'boulder-mossy': 180, driftwood: 130, seaweed: 90, pebbles: 60 };
function landscape(place) {
  const there = new Set(place.things.map(t => pieceOf(t)?.pic).filter(Boolean)), r = roll(place.id + place.name), pick = a => Array.isArray(a) ? a[Math.floor(r() * a.length)] : a, L = LAND[place.art] || LAND.road, far = [], autumn = r() < (L.fall || 0), n = Math.round, tallOf = (p, d) => TALL[p] || d;
  for (let i = 0; i < (L.tall || 0); i++) far.push({ pic: pick(['mountain-peak', 'mountain-broad', 'mountain-twin']), x: n(200 + (i + r() * 0.8) * 1600 / L.tall), y: 866, h: n(430 + r() * 230), haze: 0.52 });
  for (let i = 0; i < 4 && L.low; i++) { const p = pick(L.low); far.push({ pic: p, x: n(130 + i * 495 + r() * 160), y: 872, h: n(tallOf(p, 240) + r() * 100), haze: 0.32 }); }
  if (L.sight && r() < 0.75) { const p = pick(L.sight); far.push({ pic: p, x: n(1150 + r() * 500), y: 856, h: tallOf(p), haze: 0.22 }); }
  for (let i = 0; i < 4 && L.back; i++) far.push({ pic: 'far-forest', x: n(120 + i * 480 + r() * 60), y: 872, h: n((L.houses ? 210 : 330) + r() * 60), haze: 0.24 });
  // Standing on the ground: trees and houses first, small things at their feet.
  const spots = (L.walls || []).map(([pic, x, h], i) => ({ pic, x, y: 868 + i, h })); if (L.houses) { 
    const words = low([place.name, place.look, ...place.exits.filter(e => !/^back to /i.test(e.name)).map(e => e.name)].join(' . ')), named = NAMED.filter(([re]) => re.test(words)).map(([, pic]) => pic), mix = a => a.map(v => [r(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
    const kinds = mix(named.slice(0, L.houses).concat(mix((L.kinds || HOUSES).filter(h => !named.includes(h)))).slice(0, L.houses)); kinds.forEach((pic, i) => spots.push({ pic, x: n(190 + i * 500 + r() * 70), y: n(862 + r() * 14), ...(pic === 'barn' ? {} : { home: true }) })); }
  if (L.trees) for (let i = 0, [kinds, many] = L.trees; i < many; i++) { let p = pick(kinds); if (autumn && r() < 0.7) p = pick(['red-tree', 'gold-tree']); spots.push({ pic: p, x: n(L.houses ? 440 + i * 500 + r() * 60 : 60 + (i + r() * 0.7) * 1840 / many), y: n(846 + r() * (L.houses ? 12 : 26)) }); }
  if (L.props) { const [kinds, many, odds = 1] = L.props, left = kinds.filter(k => !there.has(k)), gaps = [440, 940, 1440]; for (let i = 0; i < many && left.length; i++) { const pic = left.splice(Math.floor(r() * left.length), 1)[0], x = gaps.splice(Math.floor(r() * gaps.length), 1)[0]; if (r() < odds) spots.push({ pic, x: n(x + r() * 80 - 40), y: n(884 + r() * 10) }); } }
  if (L.sail && r() < 0.6 && !there.has('sailboat')) far.push({ pic: 'sailboat', x: n(1150 + r() * 600), y: 834, h: 240, haze: 0.14 });
  spots.sort((a, b) => a.y - b.y); if (L.feet) for (let i = 0; i < 5; i++) spots.push({ pic: pick(L.feet), x: n(90 + i * 400 + r() * 260), y: n(882 + r() * 12) });
  for (const s of spots) far.push({ ...s, h: s.h || n(tallOf(s.pic, 300) * (0.9 + r() * 0.2)), front: true });
  if (L.near) for (let i = 0; i < 4; i++) { const p = pick(L.near); if (there.has(p) || (p === 'rowboat' && far.some(f => f.pic === p))) continue; far.push({ pic: p, x: n(100 + i * 520 + r() * 300), y: n(922 + r() * 14), h: n(tallOf(p, 120) * 0.9), front: true }); }
  return { far, water: L.water ? pick(L.water) : null, ground: L.ground, ...(L.gloom ? { gloom: L.gloom } : {}) };
}

/* ── People ─────────────────────────────────────────────────── */
const BASE = ['stand', 'talk', 'startled'];
const POSES = { boy: [...BASE, 'happy', 'angry', 'hurt', 'cast', 'fight', 'down'], girl: [...BASE, 'happy', 'angry', 'hurt', 'cast', 'fight', 'down'], thief: [...BASE, 'happy', 'angry', 'hurt', 'sneak', 'fight', 'down'], nightguard: [...BASE, 'happy', 'angry', 'sad', 'asleep', 'block', 'down'], cook: [...BASE, 'happy', 'angry', 'sad', 'knead', 'fight', 'down'], keeper: [...BASE, 'happy', 'angry', 'sad', 'bees', 'cast', 'down'], captain: ['stand', 'talk', 'sword'] };
// No picture of that? The nearest thing they can do.
const NEXT = { fight: ['sword', 'block', 'cast', 'angry', 'startled'], startled: ['sword'], angry: ['sword', 'talk'], sad: ['hurt', 'startled'], hurt: ['sad', 'startled'], happy: ['talk'], cast: ['talk'], block: ['angry', 'sword'], sneak: ['startled'], asleep: ['stand'], knead: ['stand'], bees: ['stand'] };
export const picFor = (who, pose = 'stand') => { const can = POSES[who]; return can ? `${who}-${[pose, ...(NEXT[pose] || [])].find(p => can.includes(p)) || 'stand'}` : who; };
const TALLNESS = { boy: 375, girl: 375, cook: 390, nightguard: 415, captain: 435, thief: 415, keeper: 415, 'guard-spear': 440, 'child-boy': 330, 'child-girl': 320, trickster: 345, 'old-woman': 380, 'old-man': 400, grandmother: 395, shopkeeper: 400, peddler: 430, 'rich-woman': 405, king: 435, clerk: 425, lady: 410, fairy: 270, 'dark-fairy': 330, gnome: 250, ogre: 560, troll: 480, giant: 690, blacksmith: 425, brute: 450, 'farmer-woman': 395, 'baker-woman': 390, weaver: 395, 'robber-woman': 400, 'mage-woman': 390 };
const STRETCH = { 'thief-sneak': 0.8, 'thief-fight': 0.92, 'boy-fight': 1.07, 'girl-fight': 1.06, 'cook-fight': 1.02 }, LYING = { boy: 0.25, girl: 0.25, thief: 0.28, nightguard: 0.32, cook: 0.3, keeper: 0.28 };
const GUARDS = ['guard-spear', 'guard-lantern', 'guard-young'];
// What a stranger looks like: what the storyteller chose, or what their name and first words say.
// [ words, man, woman ]
const FACES = [[/\b(dark|wicked|sharp-toothed|night) (fairy|fae|sprite)\b/, 'dark-fairy'], [/\b(fairy|fae|sprite|pixie)\b/, 'fairy'], [/\b(gnome|dwarf)\b/, 'gnome'], [/\bogre\b/, 'ogre'], [/\btroll\b/, 'troll'], [/\bgiant(ess)?\b/, 'giant'],
  [/\b(guard|soldier|watchman|sentry|guardsman|man-at-arms)\b/, 'guard'], [/\b(boy|girl|child|lad|lass|urchin|(about|barely) (nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen))\b/, 'child-boy', 'child-girl'],
  [/\b(robber|bandit|outlaw|highwayman|brigand|cutthroat)\b/, 'robber', 'robber-woman'], [/\b(thug|bully|brute)\b/, 'brute', 'robber-woman'], [/\b(old|elderly|aged|ancient|sixty|seventy|eighty|white-haired|grandfather|grandmother)\b/, 'old-man', 'old-woman'], [/\b(lady|princess|queen|countess|duchess|baroness)\b/, 'clerk', 'lady'], [/\bmathemage\b/, 'wounded-man', 'mage-woman'], [/\b(bard|minstrel|singer|fiddler)\b/, 'bard', 'weaver'],
  [/\b(smith|blacksmith|mason)\b/, 'blacksmith', 'weaver'], [/\b(fisherman|ferryman|sailor|boatman|fisher|ferry)\b/, 'fisherman', 'farmer-woman'], [/\b(reeve|clerk|steward|scribe|sheriff|notary|collector|official|priest|sexton)\b/, 'clerk', 'grandmother'], [/\b(peddler|tinker|trader|traveler|carter)\b/, 'peddler', 'farmer-woman'], [/\b(baker|innkeeper|cook|egg|market)\b/, 'shopkeeper', 'baker-woman'], [/\b(shopkeeper|merchant|grocer|storekeeper|miller)\b/, 'shopkeeper', 'rich-woman'], [/\b(weaver|seamstress|spinner|herb|healer|widow)\b/, 'old-man', 'weaver'], [/\b(farmer|shepherd|woodcutter|plowman|miner|fixes|works)\b/, 'farmer', 'farmer-woman']];
const ANYONE = { m: ['farmer', 'shopkeeper', 'peddler', 'fisherman', 'blacksmith'], f: ['farmer-woman', 'weaver', 'baker-woman', 'old-woman'] };
const real = (look, id) => look === 'guard' ? GUARDS[seed(id) % 3] : look;
export function lookOf(p, shown = new Set()) {
  const name = low(p.name), woman = isWoman(p); if (/\bcaptain\b/.test(name)) return 'captain'; if (/^(the )?(old )?king\b/.test(name)) return 'king';
  const face = p.looks || FACES.map(([re, m, f]) => (re.test(name) || re.test(low(p.core).split(/[.!?]/)[0].slice(0, 130))) && (woman && f ? f : m)).find(Boolean), hit = face && real(face, p.id);
  // Two strangers standing together should not be twins.
  if (hit && !shown.has(hit)) return hit; const pool = (woman ? ANYONE.f : ANYONE.m).map(l => real(l, p.id)).filter(Boolean), start = seed(p.id + p.name) % pool.length;
  return pool.map((_, i) => pool[(start + i) % pool.length]).find(l => !shown.has(l)) || hit || pool[start];
}
export function foePic(name) { const n = low(name), b = pieceOf({ name: n }); if (b && BEASTS.has(b.pic)) return b.pic; const f = FACES.slice(0, 11).find(([re]) => re.test(n)); return /\bcaptain\b/.test(n) ? 'captain-sword' : f ? real(f[1], n) || null : null; }

/* ── Finding room ───────────────────────────────────────────── */
const clash = (x, w, taken) => taken.some(t => Math.abs(t.x - x) < (t.w + w) / 2);
function free(xs, w, taken) { return xs.find(x => !clash(x, w, taken)) ?? xs[0]; }
const ROW = [1140, 840, 1400, 1620, 1790, 300, 160, 980, 480], BACK = [700, 1230, 430, 1560, 960, 1760, 180];

// How wide each way out is painted, for its height.
const SHAPE = { 'door-oak': 0.89, 'door-iron': 0.88, 'door-cell': 1.02, portcullis: 0.97, grate: 1.78, block: 1.33, 'gate-wood': 0.92, 'gate-castle': 0.99, 'hedge-gap': 1.25, 'bridge-wood': 2.69, 'bridge-rope': 2.68, 'bridge-stone': 2.71, 'bridge-broken': 2.96, cave: 1.13, tunnel: 1.05, 'ruin-arch': 1.12, 'ruin-stairs': 1.21, 'stairs-down': 1.13, 'stairs-up': 1.09, ladder: 0.48, gatehouse: 0.93, 'castle-wall-broken': 1.21 };
// How far two pieces cover each other. One lying below the other does not count.
const covers = (a, b) => Math.min(a.y, b.y) - Math.max(a.y - a.h, b.y - b.h) < 30 ? 0 : Math.max(0, (a.w + b.w) / 2 + 12 - Math.abs(a.x - b.x));
function beside(box, others) {
  const half = Math.min(960, box.w / 2), inFrame = x => Math.max(half, Math.min(1920 - half, x)), over = x => others.reduce((n, o) => n + covers({ ...box, x }, o), 0), from = inFrame(box.x);
  if (!over(from)) return from;
  const xs = Array.from({ length: 65 }, (_, i) => inFrame(i * 30));
  return Math.round(xs.map(x => [over(x), Math.abs(x - box.x), x]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2]);
}

// Left to right in the order they stand, each pushed only as far as it takes to clear its neighbours.
function spread(row) {
  const line = row.slice().sort((a, b) => a.x - b.x);
  let edge = 0; for (const q of line) { q.x = Math.round(Math.max(q.x, edge + q.w / 2)); edge = q.x + q.w / 2 + 12; }
  edge = 1920; for (const q of line.slice().reverse()) { q.x = Math.round(Math.min(q.x, edge - q.w / 2)); edge = q.x - q.w / 2 - 12; }
}

/* place: a scene from the map. w: the world. set: the arrangements made by hand.
   Fills in the spots that are missing and returns what the page draws. */
export function arrange(place, w, set = {}, back = false) {
  const own = set[place.id] || {}, here = place.people.concat(w.party || []), pieces = [], lamps = (own.lamps || []).map(l => ({ ...l })), taken = [], inside = !!own.room || place.art in INSIDE || (place.art in ROOMS && !own.outside);
  const room = !own.room && !own.outside && ROOMS[place.art], sky = own.sky || (inside && !own.outside ? null : w.sky || (own.outside ? 'night' : 'day')), outside = !inside || own.outside;
  const lit = (pic, x, y, h, on = true) => { const l = LAMP[pic]; if (l && on) lamps.push({ x, y: Math.round(y - h * (1 - l[0])), r: l[1], id: pic }); };

  /* What the room is made of */
  const s = { id: place.id, ambient: own.ambient || (outside ? AMBIENT[sky] : '#9a93a0') };
  if (own.room) s.room = own.room; else if (own.outside) Object.assign(s, { sky: SKY[sky], ground: own.ground });
  else if (room) { s.room = `room-${room.room || place.art}`; s.ambient = room.tint || room.rock || room.cold ? room.tint || '#a3a7ba' : INDOOR[w.sky] || INDOOR.day; }
  else if (PAINTED[place.art]) { s.room = `typing/img/place-${PAINTED[place.art]}.webp`; if (sky === 'day') s.ambient = '#ffffff'; }
  else if (inside) { s.room = INSIDE[place.art] ? `typing/img/place-${INSIDE[place.art]}.webp` : 'room-dungeon'; s.ambient = '#b9b2c4'; }
  else { place.scene ??= landscape(place); const { gloom, ...land } = place.scene; Object.assign(s, { sky: SKY[sky], ...land }); if (gloom && sky === 'day') s.ambient = gloom;
    // Somebody is home after dark.
    if (sky !== 'day') for (const f of land.far.filter(f => f.home)) lamps.push({ x: f.x, y: Math.round(f.y - f.h * 0.3), r: 170, id: 'home' });
    // Something close by frames the view. One or two, always the same for a place.
    const near = LAND[place.art]?.edge || [], pickOne = seed(place.id + 'edge'); s.edge = near.length > 2 ? near.filter((_, i) => i !== pickOne % near.length) : near; }
  s.haze = HAZE[sky] || '#223'; s.wade = !!own.wade;
  for (const d of own.decor || []) { pieces.push({ ...d, id: `decor-${pieces.length}`, wall: d.wall !== false }); lit(d.pic, d.x, d.y, d.h); }

  /* Ways out */
  const ways = place.exits, light = w.sky || 'day';
  const plan = ways.map((e, i) => {
    const def = own.exits?.[e.id], field = !def && outside, hit = def || (field ? openAir(e) : WAYS.map(([re, pic, h]) => re.test(low(e.name)) && { pic, h }).find(Boolean)) || (room && { pic: room.rock ? 'cave' : 'door-oak', h: room.rock ? 375 : 420 }); if (!hit) return null;
    const x = def?.x ?? e.spot?.x ?? (field && place.scene?.far.some(f => f.home) ? [940, 1440, 440][i % 3] : Math.round((i + 1) * 1920 / (ways.length + 1)));
    const y = def?.y ?? e.spot?.y ?? (field && /^bridge/.test(hit.pic) ? 915 : hit.pic === 'grate' ? 1010 : hit.pic === 'block' ? 650 : outside ? 880 : WALL);
    return { e, def, field, hit, x, y, h: hit.h || 430 };
  }).filter(Boolean);
  // Too many to stand side by side at full size: they all draw a little smaller.
  const wideOf = q => q.h * (SHAPE[q.hit.pic] || 0.98), total = plan.reduce((n, q) => n + wideOf(q) + 12, 0), shrink = total > 1800 ? Math.max(0.6, 1800 / total) : 1, placed = [];
  for (const q of plan) { if (!q.def) q.h = Math.round(q.h * shrink); q.w = wideOf(q); }
  if (plan.some(q => q.def)) for (const q of plan.slice().sort((a, b) => !!b.def - !!a.def)) { if (!q.def) q.x = beside(q, placed); placed.push(q); }      // those arranged by hand stay put
  else { placed.push(...plan); spread(plan); }
  for (const { e, def, field, hit, x, y, h, w: wide } of plan) {
    const spot = { x, y }; if (e.spot?.x !== x || e.spot?.y !== y) e.spot = spot;
    const open = !e.blocked, pic = open && OPENS[hit.pic] ? OPENS[hit.pic] : hit.pic; taken.push({ x, w: wide, way: true, y, h });
    pieces.push({ id: `way-${e.id}`, pic, x: spot.x, y: spot.y, h, wall: hit.pic !== 'grate', beyond: def?.beyond || (field && hit.pic !== 'tunnel' ? 'none' : room && !room.rock && /^back to /i.test(e.name) ? light : 'dark'), name: e.name, soft: hit.pic === 'block' });
    if (def?.behind && !open) pieces.push({ id: `shut-${e.id}`, ...def.behind, x: spot.x, y: spot.y, wall: true, z: 29, beyond: 'dark' });
    if (hit.pic === 'arch-warm') lamps.push({ x: spot.x, y: spot.y - 170, r: 330, id: 'warm' });
  }
  // No house or tent stands where a way out is, so no door is painted over a door.
  if (s.far) s.far = s.far.filter(f => !(f.front && (HOUSES.includes(f.pic) || /^(tent|gatehouse)$/.test(f.pic)) && placed.some(q => Math.abs(q.x - f.x) < (q.w + f.h * 0.8) / 2)));

  /* A room furnishes itself once, around its doors, and stays that way. */
  if (room) { place.scene ??= { furniture: furnish(place, taken.map(t => ({ ...t, w: t.w + 20 }))) }; const doors = taken.slice(); (place.scene.furniture || []).forEach((f, i) => { if (f.wall && clash(f.x, f.h * 0.6, doors)) return; pieces.push({ ...f, id: `f-${i}`, beyond: light }); lit(f.pic, f.x, f.y, f.h); taken.push({ x: f.x, w: f.h * (SLIM[f.pic] || 1.05), way: f.wall }); }); }

  /* Things */
  const table = () => pieces.find(p => /table$/.test(p.pic)); let small = 0;
  const seen = place.things.map(t => { const def = (own.things || []).find(d => new RegExp(d.match, 'i').test(t.name)), p = pieceOf(t); return def?.pic === null || (!def && !p) || (def && !def.pic && !p) ? null : { t, def, p: { ...(p || { h: 120, where: 'floor' }), ...(def?.pic ? { pic: def.pic } : {}), ...(def?.h ? { h: def.h } : {}) } }; }).filter(Boolean).slice(0, 11);
  seen.sort((a, b) => (a.p.where === 'small') - (b.p.where === 'small'));               // tables before what lies on them
  for (const { t, def, p } of seen) {
    const hangs = !def && (p.where === 'wall' || p.where === 'back');
    if (!def && outside && p.where === 'wall') continue;
    // A spot kept from when it was drawn as something that hangs.
    if (!def && t.spot && !t.spot.on && t.spot.y < 780 && (p.where === 'floor' || p.where === 'small')) delete t.spot;
    const wide = p.h * (/^(rowboat|raft)$/.test(p.pic) ? 2.8 : /table|bench|bed|cart|wagon|seat|statue|altar|barrow/.test(p.pic) ? 1.7 : 1.05), moved = def?.aside && ways.some(e => e.id === def.aside.when && !e.blocked);
    if (moved && !t.spot?.aside) t.spot = { x: def.aside.x, y: def.y, aside: true };
    if (!t.spot) {
      const near = table();
      if (def?.x !== undefined) t.spot = { x: def.x, y: def.y };
      else if (p.where === 'small' && near && small < 3 && !SHOVED.test(low(t.now))) t.spot = { on: near.id, dx: Math.round(near.h * (-0.42 + 0.34 * small++)) };
      else if (p.where === 'air') t.spot = { x: free(BACK, 60, taken), y: 700 + seed(t.name) % 60 };
      else if (p.where === 'wall') t.spot = { x: free(BACK, wide, taken), y: 590 };
      else if (p.where === 'back') t.spot = { x: free(BACK, wide, taken), y: WALL + 16 };
      else { const x = free(ROW, wide, taken.filter(k => !k.way)); t.spot = p.where === 'small' ? { x: x + seed(t.name) % 60 - 30, y: 960 + seed(t.name) % 80 } : { x, y: (s.water ? 945 : 880) + seed(t.name) % (s.water ? 35 : 60) }; }
    }
    const under = t.spot.on && pieces.find(q => q.id === t.spot.on); let x = under ? under.x + t.spot.dx : t.spot.x ?? 960, y = under ? under.y - under.h * 0.86 : t.spot.y ?? 960;
    if (hangs && !under && taken.some(q => q.way && Math.abs(q.x - x) < (q.w + wide) / 2)) {
      const gap = BACK.concat(230, 1330, 100, 1850).find(c => !clash(c, wide, taken)); if (gap !== undefined) { t.spot = { ...t.spot, x: gap }; x = gap; } else if (p.where === 'wall') continue;
    }
    if (!under) taken.push({ x, w: wide });
    pieces.push({ id: t.id, pic: p.pic, x, y: Math.round(y), h: p.h, wall: p.where === 'wall' || p.where === 'back' || p.where === 'air' || !!def?.wall, on: !!under, ...(FLAT.has(p.pic) ? { flat: true } : {}), z: under ? under.y + 1 : undefined, name: t.name });
    lit(p.pic, x, y, p.h, !OUT.test(low(t.now)));
  }

  /* People. The hero stands left of the middle and looks right. */
  const cast = set.people || {}, stand = own.stand || [1010, 1270, 1500, 1720, 860], hero = own.hero ?? 640, people = [], used = [], shown = new Set();
  const figure = (id, who, pose, x, o = {}) => { const lying = o.down && (POSES[who] || []).includes('down'), pic = picFor(who, lying ? 'down' : o.down ? 'stand' : pose), h = Math.round((TALLNESS[who] || 410) * (lying ? LYING[who] || 0.28 : STRETCH[pic] || 1)); shown.add(who); people.push({ id, pic, x, y: 1036 + (seed(id) % 3) * 8, h, flip: x < hero + 60 && id !== 'hero' ? true : id === 'hero', foe: picFor(who, 'fight'), ...o, ...(lying ? { down: false, lying: true } : {}) }); };
  if (!own.noHero) figure('hero', w.hero?.who === 'girl' ? 'girl' : 'boy', w.pending?.kind === 'fight' ? ((w.items || []).some(i => i.weapon && /sword|blade|dagger|knife|axe/i.test(i.name)) ? 'fight' : 'angry') : w.pending?.stage === 'cast' ? 'cast' : w.pose, hero, { down: !!w.dead });
  for (const p of here) {
    if ((own.hide || []).includes(p.id) && !p.with) continue;
    const beast = !cast[p.id] && pieceOf({ name: p.name }), pet = beast && BEASTS.has(beast.pic) ? beast : null, who = pet ? null : cast[p.id] || lookOf(p, shown);
    if (p.spot?.at !== place.id || used.includes(p.spot.x)) p.spot = { at: place.id, x: (p.with ? own.party || [hero - 170, hero + 190, hero - 330] : []).concat(stand, [380, 200]).find(x => !used.includes(x)) ?? 1400 };
    used.push(p.spot.x); if (pet) { people.push({ id: p.id, pic: pet.pic, x: p.spot.x, y: 1036, h: pet.h, flip: p.spot.x < hero, name: p.name, down: !!p.state && p.state !== 'ok', still: p.state === 'dead' }); continue; } figure(p.id, who, (!p.pose || p.pose === 'stand') && own.idle?.[p.id] || p.pose, p.spot.x, { name: p.name, down: !!p.state && p.state !== 'ok', still: p.state === 'dead' });
  }
  return { ...s, pieces, lamps: outside && sky === 'day' ? [] : lamps.slice(0, 7), people };      // a lamp does not show in daylight
}

// Something shoved stays shoved.
export function nudge(t) { if (t.spot && !t.spot.on && !t.spot.aside && SHOVED.test(low(t.now))) t.spot = { ...t.spot, x: Math.max(120, Math.min(1800, (t.spot.x ?? 960) + (seed(t.name + t.now) % 2 ? 190 : -190))) }; else if (t.spot?.on && SHOVED.test(low(t.now))) delete t.spot; }
// How someone holds themselves after a page, from what they did and how their feelings moved.
export function poseOf(story, name, was, now) {
  const n = String(name).replace(/^(the|a|an) /i, '').split(' ')[0].replace(/[^\p{L}'-]/gu, ''); if (n.length < 3) return 'stand';
  const says = (words, gap = 50) => new RegExp(`\\b${n}\\b[^.!?"“”]{0,${gap}}\\b(${words})\\b`, 'i').test(story), up = k => (now?.[k] || 0) - (was?.[k] || 0), most = Object.entries({ startled: up('fear'), angry: up('anger'), sad: up('sadness'), happy: up('joy') }).sort((a, b) => b[1] - a[1])[0];
  if (says('snores?|snoring|asleep|dozes|dozing|sleeps')) return 'asleep'; if (most[1] >= 2) return most[0];
  if (says('laughs|grins|chuckles|beams')) return 'happy'; if (says('weeps|sobs|cries|wipes (his|her) eyes')) return 'sad'; if (says('snarls|shouts|roars|glares')) return 'angry'; if (says('kneads|kneading')) return 'knead'; if (says('blocks|bars your|steps in front')) return 'block'; if (says('creeps|sneaks|slips along|tiptoes')) return 'sneak'; if (says('clutches|winces|staggers|limps')) return 'hurt';
  return new RegExp(`["”][^"“”]{0,45}\\b${n}\\b|\\b${n}\\b[^."“”]{0,70}["“]`, 'i').test(story) ? 'talk' : 'stand';
}
// Every picture this file can ask for, so a test can make sure each one is there.
export const everyPiece = () => { const flat = v => [v].flat(9).filter(x => typeof x === 'string' && x); return [...new Set([...THINGS.map(t => t[1]), ...Object.values(OPENS), ...OPENAIR.map(t => t[1]), ...WAYS.map(t => t[1]), ...NAMED.map(t => t[1]), ...HOUSES, 'chest-open', 'torch-out', 'bridge-rope', 'bridge-stone', 'bridge-broken', 'sailboat', 'red-tree', 'gold-tree',
  ...Object.values(LAND).flatMap(l => flat([l.ground, l.back, l.low, l.water, l.near, l.feet, l.sight, l.kinds, l.trees?.[0], l.props?.[0], l.walls?.map(x => x[0])])), ...Object.entries(ROOMS).flatMap(([k, r]) => [`room-${r.room || k}`, ...[...r.back, ...r.wall, ...r.floor].map(x => x[0])]), ...Object.entries(POSES).flatMap(([w, l]) => l.map(p => `${w}-${p}`)), ...GUARDS, ...FACES.flatMap(f => [f[1], f[2]]), ...Object.values(ANYONE).flat(), ...Object.keys(LOOKS)].filter(x => x && x !== 'guard'))]; };

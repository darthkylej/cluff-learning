/* ============================================================
   The math inside a spell. Pure functions, no database, no AI.

   A spell is one or more steps. Each gives what is known and asks
   for the one thing that is not:
     1. Weigh it   volume of a solid, then density (new things only)
     2. Shape it   a sine wave, when nothing joins hero and thing
     3. Power it   the energy equation, for whichever part is missing
     4. Answer it  now and then, how hard a push shoves back
   What was asked lately is remembered, so the unknown and the
   numbers keep changing. The physics is real and the weights are
   the ones on record.
============================================================ */
const PI = 3.14, G = 10;
const CARES = 45;                       // joules: safe for a rested heart
const tidy = n => Math.round(n * 1e6) / 1e6;
const places = n => { for (let d = 0; d < 6; d++) if (Math.abs(n * 10 ** d - Math.round(n * 10 ** d)) < 1e-6) return d; return 9; };
const show = n => tidy(n).toLocaleString('en-US', { maximumFractionDigits: 6 });
const cap = t => t[0].toUpperCase() + t.slice(1);
const of = (n, one) => `${show(n)} ${one}${n === 1 ? '' : 's'}`;

/* ── Pages of the spellbook that are not spells ─────────────── */
export const TOOLS = {
  volume:    { name: 'Volume', eq: 'Block: V = length × width × height\nRound bar: V = 3.14 × r × r × length', say: 'How much space a thing takes up.' },
  density:   { name: 'Density', eq: 'm = density × V', say: 'How much each bit of it weighs, times how many bits there are.' },
  period:    { name: 'Period', eq: 'T = 1 ÷ f', say: 'How long one full wave takes, when you know how many come each second.' },
  length:    { name: 'Wavelength', eq: 'L = v ÷ f', say: 'How long one wave is, when you know how fast it runs and how many come each second.' },
  amplitude: { name: 'Amplitude', eq: 'E = k × A²', say: 'A wave twice as high carries four times the energy.' },
  sine:      { name: 'The sine wave', eq: 'y = A × sin(angle)', say: 'How high the wave stands at one moment. A full wave is 360 degrees.' },
  speed:     { name: 'Speed', eq: 'v = d ÷ t', say: 'How far, divided by how long it takes.' },
  friction:  { name: 'Friction', eq: 'F = μ × m × g', say: 'Tiny bumps catching on tiny bumps. μ is the rubbing number: near 0 for ice, near 1 for rubber.' },
  air:       { name: 'The weight of air', eq: 'm = 1.2 × V', say: 'A cubic meter of air weighs 1.2 kilograms.' },
  recoil:    { name: 'Recoil', eq: 'm × v = M × V', say: 'Every push pushes back. Weight times speed is the same on both sides.' },
  work:      { name: 'Work', eq: 'E = F × d', say: 'How hard you push, times how far you keep pushing. Force is counted in newtons.' },
};

/* ── Choosing ───────────────────────────────────────────────── */
const pickFrom = (a, rand) => a[Math.min(a.length - 1, Math.floor(rand() * a.length))];
// Friendly numbers first, and none of the ones used lately.
function choose(cands, seen, rand) {
  const fresh = cands.filter(c => !seen.includes(c.tag)), pool = fresh.length ? fresh : cands;
  const best = Math.max(2, Math.min(...pool.map(c => c.dec))); return pickFrom(pool.filter(c => c.dec <= best), rand);
}
// The kind of question asked longest ago.
function rest(kinds, seen, rand) { const last = k => seen.findLastIndex(s => s.startsWith(`${k}|`)), old = Math.min(...kinds.map(last)); return pickFrom(kinds.filter(k => last(k) === old), rand); }
const WORDS = { half: 0.5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twenty: 20 };
export function numbersIn(text) { const t = String(text || '').toLowerCase(); return [...t.matchAll(/\d+(?:\.\d+)?|\.\d+/g)].map(m => Number(m[0])).concat(Object.entries(WORDS).filter(([w]) => new RegExp(`\\b${w}\\b`).test(t)).map(([, n]) => n)); }
const around = v => { const step = v < 4 ? 0.5 : 1, out = []; for (let x = step; x <= Math.max(v * 2, v + 2) + 1e-9; x += step) if (x >= v * 0.5 - 1e-9) out.push(tidy(x)); return out; };

/* ── Weighing a solid ───────────────────────────────────────── */
// Kilograms in a cube one hand (10 cm) wide, which is also grams in a cube 1 cm wide.
const DENSE = { iron: 8, steel: 8, metal: 8, brass: 8, copper: 9, silver: 10, lead: 11, gold: 19, stone: 2.5, brick: 2, glass: 2.5, wood: 0.6, wax: 1, ice: 0.9 };
const HOLLOW = /\b(cup|mug|bowl|pots?|kettle|bucket|pail|barrel|keg|cask|jar|jug|vase|bottle|lantern|lamp|cart|wagon|winch|nest|hat|cloak|scarf|blanket|cloth|rope|straw|hay|portcullis|gate|grille|bell|cage|basket|hive|teapot|bow|sack|bag|book|bed|boat|water|soup|milk|honey|flour|oil|smoke|fire|loaves|bread|tray|coins?|stack|heap|pile|gem|pebble|door|wheel|chair|stool|rat|dog|wolf|horse|cat|bird|bee|hound|squirrel)\b/i;
const MELTED = /\b(keys?|sword|knife|dagger|spoon|fork|axe|hammer|chain|ring|buckle|horseshoe|sickle|spear|arrowhead)\b/i;
const ROUND = /\b(bar|rod|pole|nail|pin|rivet|staff|stick|log|branch|beam|pillar|column|shaft)\b/i, FLAT = /\b(table|plank|board|slab|shelf|lid|panel|bench|shutter)\b/i;
const headOf = n => String(n).toLowerCase().split(/ (?:on|in|at|under|by|of|with|across|behind|to|from|as|fixed|full)\b/)[0].trim().split(' ').at(-1);
export function stuffOf(name, said) {
  const n = String(name).toLowerCase(), named = Object.keys(DENSE).find(s => new RegExp(`\\b${s}(en)?\\b`).test(n)); if (named) return named;
  if (/\b(oak|pine|ash|log|branch|plank|table|stick|staff|bench|beam|board)\b/.test(n)) return 'wood';
  if (/\b(rock|boulder|block|slab|cobble|pillar)\b/.test(n)) return 'stone';
  if (MELTED.test(n) || /\b(nail|rivet|anvil)\b/.test(n)) return 'iron';
  return DENSE[said] ? said : null;
}
export function solidOf(name, mass, said, rand = Math.random) {
  const stuff = stuffOf(name, said); if (!stuff || HOLLOW.test(headOf(name)) || !(mass > 0)) return null;
  const small = mass / DENSE[stuff] < 3, want = mass / DENSE[stuff] * (small ? 1000 : 1), melted = MELTED.test(name), round = !melted && ROUND.test(name), flat = FLAT.test(name), found = [];
  const N = [0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30].concat(small ? [40, 50, 60, 80, 100, 120] : []);
  const near = (V, s) => { if (Math.abs(V - want) / want <= 0.12) found.push({ ...s, V: tidy(V) }); };
  if (round) for (const r of [0.5, 1, 2, 3, 4, 5]) for (const l of N) { if (l >= r * 8) near(PI * r * r * l, { shape: 'round', r, l }); }
  if (!found.length) for (const h of N) for (const w of N) if (w >= h) for (const l of N) if (l >= w && (flat ? h <= 2 && w >= h * 3 : melted ? w <= 2 && l >= w * 2 : l <= w * 5 && w <= h * 5)) near(l * w * h, { shape: 'block', l, w, h });
  if (!found.length) return null;
  const s = pickFrom(found, rand); return { ...s, stuff, small, melted, density: DENSE[stuff], mass: Number((s.V * DENSE[stuff] / (small ? 1000 : 1)).toPrecision(2)) };
}
function weighSteps(s, solid) {
  const u = solid.small ? 'cm' : 'hands', cube = solid.small ? 'cubic centimeters' : 'cubic hands', it = solid.melted ? `Melted into a plain bar, ${s.thing} would be` : `${cap(s.thing)} is`;
  return [
    { key: 'volume', tag: 'volume|' + [solid.r, solid.l, solid.w, solid.h].join(), tool: 'volume', unit: cube, answer: solid.V, ask: 'How much space does it fill?',
      facts: [solid.shape === 'round' ? `${it} round: ${show(solid.r)} ${u} from its center to its edge, and ${show(solid.l)} ${u} long` : `${it} ${show(solid.l)} by ${show(solid.w)} by ${show(solid.h)} ${u}`].concat(solid.small ? [] : ['A hand is 10 centimeters']),
      eq: solid.shape === 'round' ? 'V = 3.14 × r × r × length' : 'V = length × width × height', say: 'To move a thing you must know what it weighs. Start with its size.',
      hint: solid.shape === 'round' ? `First the round end: 3.14 times ${show(solid.r)} times ${show(solid.r)}. Then times the length.` : `First ${show(solid.l)} times ${show(solid.w)}. Then times ${show(solid.h)}.`, found: `It fills ${show(solid.V)} ${cube}` },
    { key: 'density', tag: `density|${solid.stuff},${solid.V}`, tool: 'density', unit: 'kilograms', answer: solid.mass, ask: 'What does it weigh, in kilograms?',
      facts: [`It fills ${show(solid.V)} ${cube}`, solid.small ? `Each cubic centimeter of ${solid.stuff} weighs ${show(solid.density)} grams` : `Each cubic hand of ${solid.stuff} weighs ${show(solid.density)} kilograms`],
      eq: 'm = density × V', say: 'Now its weight.', hint: solid.small ? `${show(solid.density)} times ${show(solid.V)} gives grams. A kilogram is 1,000 grams.` : `${show(solid.density)} times ${show(solid.V)}.`, found: `${cap(s.thing)} weighs ${show(solid.mass)} kg` },
  ];
}

/* ── Shaping a wave ─────────────────────────────────────────── */
function waveStep(s, seen, rand) {
  const pull = s.flow === 'take', way = pull ? 'Turn the wave upside down, so that it pulls.' : 'Match it, and the wave pushes.', kinds = ['period', 'length', 'sine'].concat(s.energy >= 0.05 ? ['amplitude'] : []), kind = rest(kinds, seen, rand), C = [];
  if (kind === 'period') {
    for (const f of [2, 4, 5, 8, 10, 20, 25, 50]) C.push({ tag: `period|${f}`, dec: 0, f }); const { tag, f } = choose(C, seen, rand);
    return { key: 'period', tag, tool: 'period', unit: 'seconds', answer: 1 / f, ask: 'How long must one full wave take?', facts: [`Nothing joins you to ${s.thing}, so the energy must cross as a wave`, `${cap(s.thing)} hums ${f} times each second`], eq: 'T = 1 ÷ f', say: way, hint: `${f} waves share one second equally.`, found: `One wave takes ${of(1 / f, 'second')}` };
  }
  if (kind === 'length') {
    for (const L of [0.5, 1.5, 2, 2.5, 3, 4, 5, 6]) for (const f of [2, 3, 4, 6, 8, 12]) C.push({ tag: `length|${L},${f}`, dec: places(L * f), L, f }); const { tag, L, f } = choose(C, seen, rand);
    return { key: 'length', tag, tool: 'length', unit: 'meters', answer: L, ask: 'How long is each wave?', facts: [`Nothing joins you to ${s.thing}, so the energy must cross as a wave`, `Your wave runs ${of(L * f, 'meter')} each second`, `${cap(s.thing)} hums ${f} times each second`], eq: 'L = v ÷ f', say: way, hint: `${f} waves fit into ${of(L * f, 'meter')}.`, found: `Each wave is ${of(L, 'meter')} long` };
  }
  if (kind === 'sine') {
    for (const [d, v] of [[30, 0.5], [90, 1], [150, 0.5], [210, -0.5], [270, -1], [330, -0.5]]) for (const A of [4, 6, 8, 10, 12, 14, 18]) C.push({ tag: `sine|${d},${A}`, dec: 0, d, v, A }); const { tag, d, v, A } = choose(C, seen, rand);
    return { key: 'sine', tag, tool: 'sine', unit: 'centimeters', answer: A * v, ask: `How high is the wave when it reaches ${s.thing}? Below the middle line is less than zero.`, facts: [`Nothing joins you to ${s.thing}, so the energy must cross as a wave`, `The wave is ${of(A, 'centimeter')} high at its peak`, `It arrives ${of(d, 'degree')} into its turn, and sin ${d}° = ${show(v)}`], eq: 'y = A × sin(angle)', say: way, hint: `Multiply the peak by ${show(v)}. Mind the sign.`, found: `The wave arrives at ${of(A * v, 'centimeter')}` };
  }
  for (let A = 2; A <= 10; A++) { const k = s.energy / (A * A); if (places(k) <= 3) C.push({ tag: `amplitude|${A},${tidy(k)}`, dec: places(k), A, k }); }
  if (!C.length) for (const A of [2, 5, 10]) C.push({ tag: `amplitude|${A}`, dec: 3, A, k: Number((s.energy / (A * A)).toPrecision(3)) });
  const { tag, A, k } = choose(C, seen, rand);
  return { key: 'amplitude', tag, tool: 'amplitude', unit: 'centimeters', answer: Math.sqrt(s.energy / k), last: true, ask: 'How high must the wave be?', facts: [`Nothing joins you to ${s.thing}, so the energy must cross as a wave`, `The wave must carry ${show(s.energy)} joules`, `A wave 1 centimeter high would carry ${show(k)} joules`], eq: 'E = k × A²', say: `Energy grows with the height times itself. ${way}`, hint: `Divide ${show(s.energy)} by ${show(k)}. Then find the number that makes it when multiplied by itself.`, found: `The wave is ${of(A, 'centimeter')} high` };
}

/* ── The energy, and whichever part of it is missing ────────── */
const EQ = { fall: 'E = m × g × h', lift: 'E = m × g × h', push: 'E = ½ × m × v²', stop: 'E = ½ × m × v²', heat: 'E = m × c × change', cool: 'E = m × c × change' };
const SAY = { fall: 'Weight, times the pull of the earth, times how high it falls from.', lift: 'Weight, times the pull of the earth, times how high.', push: 'Half the weight, times the speed, times the speed again.', stop: 'Half the weight, times the speed, times the speed again.', heat: 'Weight, times the heat number, times how many degrees.', cool: 'Weight, times the heat number, times how many degrees.' };
const UNTAUGHT = 'You can feel there is one true number here. You were never taught how to find it.';
function powerStep(s, o) {
  const { seen, rand, known, text } = o, said = numbersIn(text), J = unitsIn(text).J, high = s.form === 'lift' || s.form === 'fall', m = s.mass, T = cap(s.thing), kg = `${T} weighs ${show(m)} kg`, main = { main: true };
  const field = high ? 'height' : s.form === 'push' || s.form === 'stop' ? 'speed' : 'change', fixed = said.includes(s[field]) || ((s.form === 'stop' || s.form === 'fall') && s.real);
  const E = x => tidy(high ? m * G * x : field === 'speed' ? 0.5 * m * x * x : m * s.c * x), wants = E(s[field]), calm = wants <= CARES;
  // Whatever the hero did not say is free to vary, but it never turns a safe spell deadly.
  let xs = fixed ? [s[field]] : around(s[field]).filter(x => !calm || E(x) <= CARES); if (!xs.length) xs = [s[field]];
  // They named the joules, so the question is what that buys.
  const buys = J > 0 && !fixed && s.form !== 'stop' ? Number((high ? J / (m * G) : field === 'speed' ? Math.sqrt(2 * J / m) : J / (m * s.c)).toPrecision(3)) : 0; if (buys) xs = [buys];
  // Chilling takes only as much as the gems have room for, unless the hero named the degrees.
  if (s.form === 'cool' && !fixed && !buys && wants > Math.max(CARES, o.limit || 0)) { const room = Math.max(CARES, o.limit || 0), step = 10 ** Math.floor(Math.log10(room)); xs = [Number((Math.floor(room / step) * step / (m * s.c)).toPrecision(2))]; }
  const kinds = [`${s.form}E`];
  if (known) {
    if (!fixed) kinds.push(`${s.form}X`);
    if (s.unweighed && !said.includes(m)) kinds.push(`${s.form}M`);
    if (o.solve === 'weighed') ; else if (s.form === 'push') { kinds.push('pushW', 'pushF'); if (!fixed) kinds.push('pushT'); }
    if (s.form === 'lift' && o.solve !== 'weighed') kinds.push('liftW');
  }
  // When the weight is a mystery, the energy can be what gives it away.
  const kind = buys ? `${s.form}X` : o.solve === 'mass' ? `${s.form}M` : rest(kinds.filter(k => !k.endsWith('M')), seen, rand), way = kind.slice(s.form.length);
  const C = xs.map(x => ({ tag: `${kind}|${show(m)},${x}`, dec: places(E(x)), x }));
  const { tag, x } = choose(C, seen, rand); s[field] = x; s.energy = buys ? J : E(x);
  const e = of(s.energy, 'joule'), out = { key: kind, tag, ...main, eq: known ? EQ[s.form] : null, say: known ? 'One part is missing.' : UNTAUGHT }, take = s.flow === 'take';
  const goal = s.form === 'fall' ? `It is falling from ${of(x, 'meter')} up` : s.form === 'lift' ? `It must rise ${of(x, 'meter')}` : s.form === 'push' ? `You want it moving ${of(x, 'meter')} each second` : s.form === 'stop' ? `It is moving ${of(x, 'meter')} each second` : `It must get ${of(x, 'degree')} ${s.form === 'heat' ? 'warmer' : 'colder'}`;
  const base = high ? ['The pull of the earth is 10'] : s.c ? [`The heat number of ${s.stuff} is ${show(s.c)}`] : [], power = take ? `${T} gives up ${e}` : `You put ${e} into ${s.thing}`;
  const energy = { ...out, key: `${s.form}E`, tag: `${s.form}E|${show(m)},${x}`, unit: 'joules', answer: s.energy, ask: 'How many joules?', say: known ? SAY[s.form] : UNTAUGHT, facts: [kg, ...base, goal], hint: known ? field === 'speed' ? 'First the speed times itself. Then times the weight. Then take half.' : 'Multiply all three.' : '', found: `It takes ${e}` };
  if (way === 'X') return { ...out, unit: field === 'speed' ? 'meters each second' : field === 'height' ? 'meters' : 'degrees', answer: x, ask: s.form === 'fall' ? 'How high did it fall from?' : s.form === 'lift' ? 'How high will it rise?' : s.form === 'push' ? 'How fast will it fly?' : s.form === 'stop' ? 'How fast was it going?' : `How many degrees ${s.form === 'heat' ? 'warmer' : 'colder'} will it get?`, facts: [kg, ...base, power],
    hint: field === 'speed' ? `Double the energy and divide by the weight. Then find the number that makes it when multiplied by itself.` : `Multiply the numbers you know, then divide the energy by that.`, found: goal.replace('You want it', 'It will be') };
  if (way === 'M') return { ...out, unit: 'kilograms', answer: m, ask: 'What does it weigh?', facts: [goal, ...base, take ? `That takes ${e} out of it` : `That takes ${e}`], hint: field === 'speed' ? 'Double the energy. Then divide by the speed, and by the speed again.' : 'Multiply the numbers you know, then divide the energy by that.', found: `${T} weighs ${show(m)} kg` };
  if (way === 'T') { const t = choose([2, 3, 4, 5, 0.5].map(t => ({ tag: `pushT|${x},${t}`, dec: places(x * t), t })), seen, rand); return [{ ...out, tag: t.tag, main: false, tool: 'speed', eq: 'v = d ÷ t', say: 'How fast must it fly?', unit: 'meters each second', answer: x, ask: 'What speed does it need?', facts: [`It has ${of(x * t.t, 'meter')} to cross`, `It must be there in ${of(t.t, 'second')}`], hint: `Share ${of(x * t.t, 'meter')} among ${of(t.t, 'second')}.`, found: `It must fly ${of(x, 'meter')} each second` }, energy]; }
  if (way === 'W' && s.form === 'lift') return { ...out, main: false, tool: 'work', eq: 'E = F × d', say: 'The pull is a force, counted in newtons.', unit: 'joules', answer: s.energy, ask: 'How many joules?', facts: [`The earth pulls on ${s.thing} with ${of(m * G, 'newton')}`, goal], hint: 'The force times how far it moves.', found: `It takes ${e}` };
  if (way === 'W' || way === 'F') { const d = choose([0.5, 1, 2, 3, 4, 5].map(d => ({ tag: `${kind}|${show(s.energy)},${d}`, dec: places(s.energy / d), d })), seen, rand), F = Number((s.energy / d.d).toPrecision(4)), wantF = way === 'F'; return { ...out, tag: d.tag, main: false, tool: 'work', eq: 'E = F × d', say: 'A push is a force, counted in newtons.', unit: wantF ? 'newtons' : 'joules', answer: wantF ? F : s.energy, ask: wantF ? 'How hard must you push?' : 'How many joules is that?', facts: [wantF ? power : `You push ${s.thing} with ${of(F, 'newton')}`, `You keep pushing for ${of(d.d, 'meter')}`], hint: wantF ? 'Divide the energy by the distance.' : 'The force times the distance.', found: wantF ? `You push with ${of(F, 'newton')}` : `It takes ${e}` }; }
  return energy;
}

/* ── Every other kind of energy ─────────────────────────────── */
// What the hero said, with its unit.
export function unitsIn(text) {
  const t = String(text || '').toLowerCase().replace(/,(?=\d{3})/g, ''), BIG = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12 }, n = (re) => { const m = new RegExp(`(\\d+(?:\\.\\d+)?|\\.\\d+|half a|one|two|three|four|five|ten|twenty|an?(?=[ -]*(?:thousand|million|billion|trillion)))[ -]*(thousand|million|billion|trillion)?[ -]*(?:of )?(?:${re})\\b`).exec(t); return m ? (/^an?$/.test(m[1]) ? 1 : WORDS[m[1].split(' ')[0]] ?? Number(m[1])) * (BIG[m[2]] || 1) : undefined; };
  return { J: n('joules?|j'), W: n('watts?|w'), s: n('seconds?|secs?|s'), v: n('meters? (?:per|a|each) second|m/s'), m: n('meters?(?! (?:per|a|each))|m(?!/)'), V: n('volts?|v'), g: n('grams?|g') };
}
/* Two numbers multiplied make the energy. Any one of the three can be the missing one.
   a, b: { all: numbers to choose from, said: what the hero fixed, unit, fact, ask, found, hint }
   energy: how they combine. back: the other one, from the energy and one of them. */
function twoStep(s, o, d) {
  const { seen, rand, known, J } = o, fix = p => p.said > 0 ? [p.said] : p.all, C = [], worth = (a, b) => tidy(d.energy(a, b)), take = s.flow === 'take';
  if (J > 0) for (const [key, other] of [['a', 'b'], ['b', 'a']]) if (!(d[key].said > 0)) for (const y of fix(d[other])) { const x = Number(d.back(key, J, y).toPrecision(3)); if (x > 0 && !d[key].locked) C.push({ way: key, a: key === 'a' ? x : y, b: key === 'b' ? x : y, dec: places(x), e: J }); }
  if (!C.length) for (const a of fix(d.a)) for (const b of fix(d.b)) { const e = worth(a, b); if (e > 0) C.push({ a, b, dec: places(e), e }); }
  const safe = C.filter(c => c.e <= (o.limit || CARES) && c.e >= 1), cheap = safe.length ? safe : [C.reduce((x, y) => y.e < x.e ? y : x)], open = ['a', 'b'].filter(k => !(d[k].said > 0) && !d[k].locked);
  const ways = J > 0 && C[0].way ? null : ['E', ...(known ? open : [])], way = ways && rest(ways.map(k => s.form + k), seen, rand).slice(s.form.length);
  const c = choose(cheap.map(c => ({ ...c, tag: `${s.form}${c.way || way}|${tidy(c.a)},${tidy(c.b)}` })), seen, rand), w = c.way || way, e = of(c.e, 'joule'); s.energy = c.e; s.a = c.a; s.b = c.b;
  const out = { key: s.form + w, tag: c.tag, main: true, eq: known ? d.eq : null, say: known ? w === 'E' ? d.say : 'One part is missing.' : UNTAUGHT }, power = take ? `You draw out ${e}` : `You put in ${e}`;
  if (w === 'E') return { ...out, unit: 'joules', answer: c.e, ask: 'How many joules?', facts: [...(d.more || []), d.a.fact(c.a), d.b.fact(c.b)], hint: known ? d.hint || 'Multiply them.' : '', found: `It takes ${e}` };
  const p = d[w], q = d[w === 'a' ? 'b' : 'a'], y = w === 'a' ? c.b : c.a, x = w === 'a' ? c.a : c.b;
  return { ...out, unit: p.unit, answer: x, ask: p.ask, facts: [power, ...(d.more || []), q.fact(y)], hint: known ? p.hint || 'Divide the energy by the number you know.' : '', found: p.found(x) };
}
// A flash is short and fierce, a glow is long and soft. Take the numbers that fit what they asked for.
const mood = text => /\b(blind\w*|glare|dazzl\w*|flash\w*|burst|brilliant|bang|crack|boom|thunder\w*|blast)\b/i.test(text || '') ? 'fierce' : /\b(glow\w*|soft\w*|faint\w*|gentle|dim|lantern|candle|see by|hum|whisper|murmur|music|song|voice)\b/i.test(text || '') ? 'soft' : '';
const fit = (all, m, up) => m === 'fierce' ? (up ? all.slice(-4) : all.slice(0, 4)) : m === 'soft' ? (up ? all.slice(0, 3) : all.slice(-5)) : all;
const TIMES = [0.1, 0.2, 0.5, 1, 2, 3, 4, 5, 10], DROPS = [0.1, 0.2, 0.5, 1, 2];
const shine = (u, what, lamp, m) => ({ eq: 'E = P × t', say: `Watts are joules each second. So: ${what}, times how long.`, energy: (a, b) => a * b, back: (k, J, y) => J / y,
  a: { ...lamp, all: fit(lamp.all, m, true), said: u.W, unit: 'watts', hint: 'Watts are joules each second. Share the energy among the seconds.', found: x => `It is ${of(x, 'watt')}` }, b: { all: fit(TIMES, m, false), said: u.s, unit: 'seconds', fact: x => `It must last ${of(x, 'second')}`, ask: 'How long will it last?', hint: 'Each second costs the watts once. How many times do they fit?', found: x => `It lasts ${of(x, 'second')}` } });
const CRAFT = {
  light: (s, u, m) => shine(u, 'how bright', { all: [2, 5, 10, 20, 40, 50, 100, 200], fact: x => `It must shine with ${of(x, 'watt')} of pure light`, ask: 'How many watts bright will it be?' }, m),
  dark: (s, u) => ({ ...shine(u, 'the light being made', { all: [1, 2, 3, 4, 5], fact: x => `The light you drink is ${of(x, 'watt')}`, ask: 'How many watts of light can you drink?' }), b: { all: [2, 3, 4, 5, 6, 8, 10, 12, 15, 20], said: u.s, unit: 'seconds', fact: x => `It must stay dark for ${of(x, 'second')}`, ask: 'How long will it stay dark?', hint: 'How many times do the watts fit into the joules?', found: x => `It stays dark for ${of(x, 'second')}` } }),
  sound: (s, u, m) => shine(u, 'how loud', { all: [0.5, 1, 2, 4, 5, 10], fact: x => `It must be ${of(x, 'watt')} loud`, ask: 'How many watts loud will it be?' }, m),
  hush: (s, u) => ({ ...shine(u, 'the sound being made', { all: [0.2, 0.5, 1, 1.5, 2], fact: x => `The noise you swallow is ${of(x, 'watt')}`, ask: 'How many watts of sound can you swallow?' }), b: { all: [5, 6, 8, 10, 12, 15, 20, 30], said: u.s, unit: 'seconds', fact: x => `The silence must last ${of(x, 'second')}`, ask: 'How long will the silence last?', hint: 'How many times do the watts fit into the joules?', found: x => `The silence lasts ${of(x, 'second')}` } }),
  spark: (s, u) => ({ eq: 'E = Q × V', say: 'Charge is counted in coulombs. Multiply it by the volts.', energy: (a, b) => a * b, back: (k, J, y) => J / y, a: { all: [0.001, 0.002, 0.003, 0.004, 0.005, 0.01, 0.02], unit: 'coulombs', fact: x => `${of(x, 'coulomb')} of charge will jump`, ask: 'How much charge must jump?', hint: 'Divide the joules by the volts.', found: x => `${of(x, 'coulomb')} will jump` }, b: { all: [500, 1000, 2000, 3000, 4000, 5000, 8000, 10000], said: u.V, unit: 'volts', fact: x => `${of(x, 'volt')} push it`, ask: 'How many volts must push it?', hint: 'Divide the joules by the coulombs.', found: x => `${of(x, 'volt')} push it` } }),
  lightning: (s, u) => ({ eq: 'E = Q × V', say: 'Charge is counted in coulombs. Multiply it by the volts. A bolt takes millions of them.', energy: (a, b) => a * b, back: (k, J, y) => J / y, a: { all: [1, 2, 4, 5, 10], unit: 'coulombs', fact: x => `${of(x, 'coulomb')} of charge will leap`, ask: 'How much charge must leap?', hint: 'Divide the joules by the volts.', found: x => `${of(x, 'coulomb')} will leap` }, b: { all: [100000000, 200000000, 500000000], said: u.V, unit: 'volts', fact: x => `${of(x, 'volt')} drive it`, ask: 'How many volts must drive it?', hint: 'Divide the joules by the coulombs.', found: x => `${of(x, 'volt')} drive it` } }),
  spring: (s, u) => ({ eq: 'E = ½ × k × x²', say: 'Half the stiffness, times the bend, times the bend again.', hint: 'First the bend times itself. Then times the stiffness. Then take half.', energy: (k, x) => 0.5 * k * x * x, back: (w, J, y) => w === 'a' ? 2 * J / (y * y) : Math.sqrt(2 * J / y), a: { all: [100, 200, 300, 400, 500, 800, 1000], unit: 'newtons for each meter', fact: k => `${cap(s.thing)} pushes back with ${of(k, 'newton')} for each meter it bends`, ask: 'How stiff is it?', hint: 'Double the energy. Then divide by the bend, and by the bend again.', found: k => `Its stiffness is ${show(k)}` }, b: { all: [0.1, 0.2, 0.3, 0.4, 0.5], said: u.m, unit: 'meters', fact: x => `You bend it ${of(x, 'meter')}`, ask: 'How far will it bend?', hint: 'Double the energy and divide by the stiffness. Then find the number that makes it when multiplied by itself.', found: x => `It bends ${of(x, 'meter')}` } }),
  melt: (s, u) => ({ eq: 'E = m × L', say: 'Grams, times what each gram needs.', energy: (m, L) => m * L, back: (k, J, y) => J / y, a: { all: [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50], said: u.g, unit: 'grams', fact: m => `You mean to ${s.form} ${of(m, 'gram')}`, ask: `How many grams will ${s.form}?`, hint: 'Divide the joules by what one gram needs.', found: m => `${of(m, 'gram')} will ${s.form}` }, b: { all: [s.L], locked: true, unit: 'joules', fact: L => `Each gram of ${s.form === 'melt' && s.stuff === 'water' ? 'ice' : s.stuff} ${s.form === 'melt' ? 'drinks' : 'gives up'} ${show(L)} joules as it turns ${s.form === 'melt' ? 'liquid' : 'solid'}` } }),
};
CRAFT.freeze = CRAFT.melt;
const tool = (key, tag, o) => ({ key, tag: `${key}|${tag}`, tool: key, ...o });
// Rubbing is a force first. Then it is paid for over a distance.
function rubSteps(s, o, u) {
  const F = tidy(s.mu * s.mass * G), T = cap(s.thing);
  const first = tool('friction', `${s.mu},${show(s.mass)}`, { unit: 'newtons', answer: F, ask: 'How hard does the floor hold on to it?', facts: [`${T} weighs ${show(s.mass)} kg`, 'The pull of the earth is 10', `Its rubbing number, μ, is ${show(s.mu)}`], eq: 'F = μ × m × g', say: 'Rubbing is a force, counted in newtons.', hint: 'Multiply all three.', found: `The rubbing is ${of(F, 'newton')}` });
  return [first, twoStep(s, o, { eq: 'E = F × d', say: 'The force, times how far.', energy: (f, d) => f * d, back: (k, J, y) => J / y, a: { all: [F], locked: true, unit: 'newtons', fact: () => `The rubbing is ${of(F, 'newton')}` }, b: { all: [0.1, 0.2, 0.5, 1, 1.5, 2, 3, 4, 5, 10], said: u.m, unit: 'meters', fact: d => s.form === 'slick' ? `It must slide freely for ${of(d, 'meter')}` : `It must hold over ${of(d, 'meter')}`, ask: s.form === 'slick' ? 'How far will it slide freely?' : 'Over how far will it hold?', hint: 'Divide the energy by the force.', found: d => `It works for ${of(d, 'meter')}` } })];
}
function windSteps(s, o, u) {
  const speeds = u.v > 0 ? [u.v] : [1, 2, 3, 4, 5, 6, 8, 10], C = []; for (const V of [1, 2, 5, 10, 20, 50]) if (speeds.some(v => { const e = 0.6 * V * v * v; return e >= 2 && e <= (o.J || o.limit || CARES); })) C.push({ tag: `air|${V}`, dec: 1, V });
  const { V } = C.length ? choose(C, o.seen, o.rand) : { V: 1 }, m = tidy(1.2 * V); s.V = V; s.mass = m;
  return [tool('air', V, { unit: 'kilograms', answer: m, ask: 'What does that much air weigh?', facts: [`The gust is ${of(V, 'cubic meter')} of air`, 'Each cubic meter of air weighs 1.2 kg'], eq: 'm = 1.2 × V', say: 'Air is light, but it is not nothing.', hint: `1.2, ${V} times.`, found: `The gust weighs ${show(m)} kg` }),
    twoStep(s, o, { eq: 'E = ½ × m × v²', say: SAY.push, hint: 'First the speed times itself. Then times the weight. Then take half.', energy: (a, v) => 0.5 * a * v * v, back: (k, J, y) => Math.sqrt(2 * J / y), a: { all: [m], locked: true, unit: 'kilograms', fact: () => `The gust weighs ${show(m)} kg` }, b: { all: speeds, said: u.v, unit: 'meters each second', fact: v => `It must blow at ${of(v, 'meter')} each second`, ask: 'How fast will it blow?', hint: 'Double the energy and divide by the weight. Then find the number that makes it when multiplied by itself.', found: v => `It blows at ${of(v, 'meter')} each second` } })];
}
// Measure the piece, weigh it, lift it out.
function shapeSteps(s, o, u) {
  const stuff = stuffOf(s.thing, s.stuff) || 'stone', C = []; for (const l of [5, 10, 20, 30, 40, 50]) for (const w of [2, 5, 10, 20]) for (const h of [2, 4, 5, 10]) if (w <= l && h <= w) { const m = tidy(l * w * h * DENSE[stuff] / 1000); if (m >= 0.2 && m <= 20 && places(m) <= 2) C.push({ tag: `volume|${l},${w},${h}`, dec: places(m), l, w, h, m }); }
  const { l, w, h, m } = choose(C, o.seen, o.rand), V = l * w * h, tall = u.m > 0 ? [u.m] : DROPS; s.mass = m; s.piece = `${l} by ${w} by ${h} cm of ${stuff}`;
  return [{ ...tool('volume', `${l},${w},${h}`, { unit: 'cubic centimeters', answer: V, ask: 'How much will you move?', facts: [`The piece is ${l} by ${w} by ${h} cm`], eq: 'V = length × width × height', say: 'Say exactly which piece you mean. Start with its size.', hint: `First ${l} times ${w}. Then times ${h}.`, found: `The piece fills ${show(V)} cubic centimeters` }) },
    { ...tool('density', `${stuff},${V}`, { unit: 'kilograms', answer: m, ask: 'What does the piece weigh, in kilograms?', facts: [`The piece fills ${show(V)} cubic centimeters`, `Each cubic centimeter of ${stuff} weighs ${show(DENSE[stuff])} grams`], eq: 'm = density × V', say: 'Now its weight.', hint: `${show(DENSE[stuff])} times ${show(V)} gives grams. A kilogram is 1,000 grams.`, found: `The piece weighs ${show(m)} kg` }), key: 'chip' },
    twoStep(s, o, { eq: 'E = m × g × h', say: SAY.lift, hint: 'Multiply all three.', more: ['The pull of the earth is 10'], energy: (a, b) => a * G * b, back: (k, J, y) => J / (y * G), a: { all: [m], locked: true, unit: 'kilograms', fact: () => `The piece weighs ${show(m)} kg` }, b: { all: tall, said: u.m, unit: 'meters', fact: x => `It must move up ${of(x, 'meter')}`, ask: 'How high can you raise it?', hint: 'Multiply the weight by 10, then divide the energy by that.', found: x => `It rises ${of(x, 'meter')}` } })];
}
const MANY = { slick: rubSteps, grip: rubSteps, wind: windSteps, shape: shapeSteps };
// Every push pushes back, on whoever does the pushing.
const BODY = 50;
function recoilStep(s) { const V = tidy(s.mass * s.speed / BODY); return places(V) <= 3 && V >= 0.02 ? tool('recoil', `${show(s.mass)},${show(s.speed)}`, { unit: 'meters each second', answer: V, ask: 'How fast does it push you back?', facts: [`${cap(s.thing)} weighs ${show(s.mass)} kg`, `It leaves at ${of(s.speed, 'meter')} each second`, `You weigh ${BODY} kg`], eq: 'm × v = M × V', say: 'Every push pushes back. Brace yourself by just enough.', hint: `First ${show(s.mass)} times ${show(s.speed)}. Then share it among your ${BODY} kilograms.`, found: `It shoves you back at ${of(V, 'meter')} each second` }) : null; }
// The spell in plain words, for the storyteller.
export function inWords(s) {
  if (s.words) return s.words;
  const t = { light: () => `${of(s.a, 'watt')} of pure light for ${of(s.b, 'second')}`, dark: () => `darkness for ${of(s.b, 'second')}`, sound: () => `a sound of ${of(s.a, 'watt')} for ${of(s.b, 'second')}`, hush: () => `silence for ${of(s.b, 'second')}`, spark: () => `a spark of ${of(s.b, 'volt')}`, lightning: () => `a bolt of lightning carrying ${of(s.energy, 'joule')}`, spring: () => `${s.thing} bent ${of(s.b, 'meter')}`, melt: () => `${of(s.a, 'gram')} melted`, freeze: () => `${of(s.a, 'gram')} frozen`, slick: () => `${s.thing} slides without rubbing for ${of(s.b, 'meter')}`, grip: () => `${s.thing} grips fast over ${of(s.b, 'meter')}`, wind: () => `${of(s.V, 'cubic meter')} of air blowing at ${of(s.b, 'meter')} each second`, shape: () => `a piece ${s.piece} moved ${of(s.b, 'meter')}`, fall: () => `all of its fall from ${of(s.height, 'meter')} taken out of it`, lift: () => `${of(s.height, 'meter')} up`, stop: () => 'all of its motion taken out of it', push: () => `to ${of(s.speed, 'meter')} each second`, heat: () => `by ${of(s.change, 'degree')}`, cool: () => `by ${of(s.change, 'degree')}` }[s.form]; return t ? t() : '';
}

/* ── The whole spell ────────────────────────────────────────── */
/* s: from spellOf. Its mass, speed and energy may be settled here.
   o.known  the hero has this page of the spellbook
   o.wave   nothing joins the hero to it, so the energy crosses as a wave
   o.seen   what was asked lately   o.text  the hero's own words */
export function stepsOf(s, o) {
  const opt = { rand: Math.random, ...o, seen: (o.seen || []).slice() }, steps = [], u = unitsIn(opt.text); opt.J = u.J;
  if (CRAFT[s.form] || MANY[s.form]) {
    const power = MANY[s.form] ? MANY[s.form](s, opt, u) : [twoStep(s, opt, CRAFT[s.form](s, u, mood(opt.text)))];
    if (!opt.wave || s.own) return power; const wave = waveStep(s, opt.seen, opt.rand); return wave.last ? [...power, wave] : [wave, ...power];
  }
  const solid = s.unweighed && opt.known && !numbersIn(opt.text).includes(s.mass) ? solidOf(s.thing, s.mass, s.stuff, opt.rand) : null;
  // Now and then the energy itself gives the weight away. Otherwise it is measured first.
  let solve = 'other';
  if (solid && opt.rand() < 0.25) solve = 'mass'; else if (solid) { solve = 'weighed'; s.mass = solid.mass; steps.push(...weighSteps(s, solid)); }
  const power = [powerStep(s, { ...opt, solve })].flat();
  if (opt.wave) { const wave = waveStep(s, opt.seen, opt.rand); steps.push(...(wave.last ? [...power, wave] : [wave, ...power])); } else steps.push(...power);
  if (s.form === 'push' && opt.known && !opt.wave && !s.group && s.mass >= 0.5 && opt.rand() < 0.35) { const back = recoilStep(s); if (back) { steps.push(back); s.recoil = back.answer; } }
  s.weighs = !!solid; return steps;
}
// Close enough counts: 5% is clean, so 9.8 and 10 both work. 20% wobbles.
export function judge(step, answer) {
  const a = Number(answer); if (answer === '' || answer === null || !Number.isFinite(a)) return 'wrong';
  const off = Math.abs(a - step.answer) / Math.abs(step.answer); return off <= 0.05 + 1e-9 ? 'true' : off <= 0.2 + 1e-9 ? 'close' : 'wrong';
}
// What the player is shown. The answers never leave the server.
export function askOf(steps, at, tries) {
  const s = steps[at], done = steps.slice(0, at).map(x => x.found);
  return { part: at + 1, parts: steps.length, done: done.filter(d => !s.facts.includes(d)), facts: s.facts, eq: s.eq || null, say: s.say, ask: s.ask, unit: s.unit, tries, hint: tries ? s.hint || null : null };
}

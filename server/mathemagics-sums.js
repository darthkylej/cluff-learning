/* ============================================================
   The math inside a spell. Pure functions, no database, no AI.

   A spell is one or more steps. Each gives what is known and asks
   for the one thing that is not:
     1. Weigh it   volume of a solid, then density (new things only)
     2. Shape it   a sine wave, when nothing joins hero and thing
     3. Power it   the energy equation, for whichever part is missing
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
const EQ = { lift: 'E = m × g × h', push: 'E = ½ × m × v²', stop: 'E = ½ × m × v²', heat: 'E = m × c × change', cool: 'E = m × c × change' };
const SAY = { lift: 'Weight, times the pull of the earth, times how high.', push: 'Half the weight, times the speed, times the speed again.', stop: 'Half the weight, times the speed, times the speed again.', heat: 'Weight, times the heat number, times how many degrees.', cool: 'Weight, times the heat number, times how many degrees.' };
const UNTAUGHT = 'You can feel there is one true number here. You were never taught how to find it.';
function powerStep(s, o) {
  const { seen, rand, known, text } = o, said = numbersIn(text), m = s.mass, T = cap(s.thing), kg = `${T} weighs ${show(m)} kg`, main = { main: true };
  const field = s.form === 'lift' ? 'height' : s.form === 'push' || s.form === 'stop' ? 'speed' : 'change', fixed = said.includes(s[field]) || (s.form === 'stop' && s.real);
  const E = x => tidy(s.form === 'lift' ? m * G * x : field === 'speed' ? 0.5 * m * x * x : m * s.c * x), wants = E(s[field]), calm = wants <= CARES;
  // Whatever the hero did not say is free to vary, but it never turns a safe spell deadly.
  let xs = fixed ? [s[field]] : around(s[field]).filter(x => !calm || E(x) <= CARES); if (!xs.length) xs = [s[field]];
  const kinds = [`${s.form}E`];
  if (known) {
    if (!fixed) kinds.push(`${s.form}X`);
    if (s.unweighed && !said.includes(m)) kinds.push(`${s.form}M`);
    if (o.solve === 'weighed') ; else if (s.form === 'push') { kinds.push('pushW', 'pushF'); if (!fixed) kinds.push('pushT'); }
    if (s.form === 'lift' && o.solve !== 'weighed') kinds.push('liftW');
  }
  // When the weight is a mystery, the energy can be what gives it away.
  const kind = o.solve === 'mass' ? `${s.form}M` : rest(kinds.filter(k => !k.endsWith('M')), seen, rand), way = kind.slice(s.form.length);
  const C = xs.map(x => ({ tag: `${kind}|${show(m)},${x}`, dec: places(E(x)), x }));
  const { tag, x } = choose(C, seen, rand); s[field] = x; s.energy = E(x);
  const e = of(s.energy, 'joule'), out = { key: kind, tag, ...main, eq: known ? EQ[s.form] : null, say: known ? 'One part is missing.' : UNTAUGHT }, take = s.flow === 'take';
  const goal = s.form === 'lift' ? `It must rise ${of(x, 'meter')}` : s.form === 'push' ? `You want it moving ${of(x, 'meter')} each second` : s.form === 'stop' ? `It is moving ${of(x, 'meter')} each second` : `It must get ${of(x, 'degree')} ${s.form === 'heat' ? 'warmer' : 'colder'}`;
  const base = s.form === 'lift' ? ['The pull of the earth is 10'] : s.c ? [`The heat number of ${s.stuff} is ${show(s.c)}`] : [], power = take ? `${T} gives up ${e}` : `You put ${e} into ${s.thing}`;
  const energy = { ...out, key: `${s.form}E`, tag: `${s.form}E|${show(m)},${x}`, unit: 'joules', answer: s.energy, ask: 'How many joules?', say: known ? SAY[s.form] : UNTAUGHT, facts: [kg, ...base, goal], hint: known ? field === 'speed' ? 'First the speed times itself. Then times the weight. Then take half.' : 'Multiply all three.' : '', found: `It takes ${e}` };
  if (way === 'X') return { ...out, unit: field === 'speed' ? 'meters each second' : field === 'height' ? 'meters' : 'degrees', answer: x, ask: s.form === 'lift' ? 'How high will it rise?' : s.form === 'push' ? 'How fast will it fly?' : s.form === 'stop' ? 'How fast was it going?' : `How many degrees ${s.form === 'heat' ? 'warmer' : 'colder'} will it get?`, facts: [kg, ...base, power],
    hint: field === 'speed' ? `Double the energy and divide by the weight. Then find the number that makes it when multiplied by itself.` : `Multiply the numbers you know, then divide the energy by that.`, found: goal.replace('You want it', 'It will be') };
  if (way === 'M') return { ...out, unit: 'kilograms', answer: m, ask: 'What does it weigh?', facts: [goal, ...base, take ? `That takes ${e} out of it` : `That takes ${e}`], hint: field === 'speed' ? 'Double the energy. Then divide by the speed, and by the speed again.' : 'Multiply the numbers you know, then divide the energy by that.', found: `${T} weighs ${show(m)} kg` };
  if (way === 'T') { const t = choose([2, 3, 4, 5, 0.5].map(t => ({ tag: `pushT|${x},${t}`, dec: places(x * t), t })), seen, rand); return [{ ...out, tag: t.tag, main: false, tool: 'speed', eq: 'v = d ÷ t', say: 'How fast must it fly?', unit: 'meters each second', answer: x, ask: 'What speed does it need?', facts: [`It has ${of(x * t.t, 'meter')} to cross`, `It must be there in ${of(t.t, 'second')}`], hint: `Share ${of(x * t.t, 'meter')} among ${of(t.t, 'second')}.`, found: `It must fly ${of(x, 'meter')} each second` }, energy]; }
  if (way === 'W' && s.form === 'lift') return { ...out, main: false, tool: 'work', eq: 'E = F × d', say: 'The pull is a force, counted in newtons.', unit: 'joules', answer: s.energy, ask: 'How many joules?', facts: [`The earth pulls on ${s.thing} with ${of(m * G, 'newton')}`, goal], hint: 'The force times how far it moves.', found: `It takes ${e}` };
  if (way === 'W' || way === 'F') { const d = choose([0.5, 1, 2, 3, 4, 5].map(d => ({ tag: `${kind}|${show(s.energy)},${d}`, dec: places(s.energy / d), d })), seen, rand), F = Number((s.energy / d.d).toPrecision(4)), wantF = way === 'F'; return { ...out, tag: d.tag, main: false, tool: 'work', eq: 'E = F × d', say: 'A push is a force, counted in newtons.', unit: wantF ? 'newtons' : 'joules', answer: wantF ? F : s.energy, ask: wantF ? 'How hard must you push?' : 'How many joules is that?', facts: [wantF ? power : `You push ${s.thing} with ${of(F, 'newton')}`, `You keep pushing for ${of(d.d, 'meter')}`], hint: wantF ? 'Divide the energy by the distance.' : 'The force times the distance.', found: wantF ? `You push with ${of(F, 'newton')}` : `It takes ${e}` }; }
  return energy;
}

/* ── The whole spell ────────────────────────────────────────── */
/* s: from spellOf. Its mass, speed and energy may be settled here.
   o.known  the hero has this page of the spellbook
   o.wave   nothing joins the hero to it, so the energy crosses as a wave
   o.seen   what was asked lately   o.text  the hero's own words */
export function stepsOf(s, o) {
  const opt = { rand: Math.random, ...o, seen: (o.seen || []).slice() }, steps = [];
  const solid = s.unweighed && opt.known && !numbersIn(opt.text).includes(s.mass) ? solidOf(s.thing, s.mass, s.stuff, opt.rand) : null;
  // Now and then the energy itself gives the weight away. Otherwise it is measured first.
  let solve = 'other';
  if (solid && opt.rand() < 0.25) solve = 'mass'; else if (solid) { solve = 'weighed'; s.mass = solid.mass; steps.push(...weighSteps(s, solid)); }
  const power = [powerStep(s, { ...opt, solve })].flat();
  if (opt.wave) { const wave = waveStep(s, opt.seen, opt.rand); steps.push(...(wave.last ? [...power, wave] : [wave, ...power])); } else steps.push(...power);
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

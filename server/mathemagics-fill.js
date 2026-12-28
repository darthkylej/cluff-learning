// Filling a gem from something hot. The rules move the energy; the storyteller only describes it.
const line = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const n2 = x => Math.round(x * 100) / 100;
// What can be drawn on: its weight, its heat number, and how many degrees it can give up.
const SOURCES = [
  [/\b(stove|oven|forge|furnace)\b/i, { name: 'the iron stove', match: 'stove|oven|forge|furnace', mass: 120, c: 450, most: 300 }],
  [/\b(fireplace|hearth|bonfire|campfire|cook ?fire|fires?|flames|blaze|embers|coals)\b/i, { name: 'the fire and its stones', match: 'fireplace|hearth|fire|embers|coals', mass: 400, c: 800, most: 200 }],
  [/\bbrazier\b/i, { name: 'the iron brazier', match: 'brazier', mass: 30, c: 450, most: 400 }],
  [/\btorch(es)?\b/i, { name: 'the torch', match: 'torch', mass: 1, c: 1000, most: 500 }],
  [/\b(lanterns?|lamps?)\b/i, { name: 'the lantern', match: 'lantern|lamp', mass: 0.5, c: 500, most: 200 }],
  [/\bcandle\b/i, { name: 'the candle', match: 'candle', mass: 0.05, c: 2000, most: 100 }],
];
// What is everywhere, if the story has shown it.
const WIDE = [
  [/\b(river|stream|lake|sea|pond|water|marsh|spring|flood)\b/i, { name: 'the water', mass: 50, c: 4200, most: 10 }],
  [/\b(ground|earth|mud|sand|rocks?|cliff|cobbles|floor|wall)\b/i, { name: 'the ground', mass: 20, c: 800, most: 20 }],
  [/\b(air|wind)\b/i, { name: 'the air', mass: 12, c: 1000, most: 10 }],
];
// A living body gives up a degree at the very most, which is far more than any gem can hold.
const BODY = { c: 3500, most: 1, alive: true }, BEAST = /\b(horse|gelding|roan|mare|stallion|pony|mule|donkey|ox|cow|dog|goat|sheep)\b/i;
const esc = t => t.replace(/[^\p{L}\p{N}' -]/gu, ''), bareName = n => n.toLowerCase().replace(/^(?:(?:the|a|an|old|young|captain|corporal|sergeant|lady|lord|master|mistress) )+/, '');
// folk: { id, name, woman } for people here, { name, mass } for things. Only what the energy is truly taken out of counts.
function fromWhom(t, near, folk) {
  if (/^\s*(?:i\s+)?(?:tell|ask|say|order|command|show|teach)\b/.test(t)) return null;
  const out = '(?:from|out of|drain(?:ing)?|touch(?:ing)?|hold(?:ing)? on to|grab(?:bing)?|using|in)\\s+(?:(?:the|a|an|my|his|her|old|young|captain|corporal|sergeant)\\s+)*', hit = (n, gap = '') => n && new RegExp(`\\b${out}${gap}${esc(n)}\\b`, 'iu').test(t);
  const people = folk.filter(p => p.person); let who = people.find(p => hit(bareName(p.name)) || hit(bareName(p.name).split(' ')[0]));
  // "From him" is whoever was spoken of last.
  const him = !who && /\b(?:from|out of|drain|touch)\s+(him|her)\b/.exec(t); if (him) who = people.filter(p => !!p.woman === (him[1] === 'her')).map(p => [near.toLowerCase().lastIndexOf(bareName(p.name).split(' ')[0]), p]).filter(([i]) => i >= 0).sort((a, b) => b[0] - a[0])[0]?.[1];
  if (who) return { ...BODY, name: who.name, mass: who.mass || 70, person: who.id };
  const thing = folk.filter(p => !p.person && !/\bgems?\b/i.test(p.name)).find(p => hit(bareName(p.name)) || hit(bareName(p.name).split(/ (?:on|in|at|under|by|of|with|across|to|from) /)[0].split(' ').at(-1), '(?:[a-z]+\\s+){0,2}'));
  if (thing) return BEAST.test(thing.name) ? { ...BODY, name: thing.name, mass: Math.max(20, thing.mass || 400) } : { name: thing.name, mass: Math.max(0.05, thing.mass || 1), c: 800, most: 20 };
  return WIDE.find(([r], i) => { const m = r.exec(t); return m && hit(m[1]) && (i > 0 || r.test(near)); })?.[1] || null;
}
// A wood on fire holds more than any gem can take.
const WILD = { name: 'the burning woods', mass: 50000000, c: 1000, most: 500, wild: true };
const ABLAZE = /\bforest fire\b|\bwildfire\b|\bburning (?:\w+ )?(?:woods|forest|trees)\b|\b(?:woods|forest|trees)\b[^.!?]{0,40}\b(?:fire|flames|ablaze|burning)\b|\bwall of (?:fire|flames?|orange)\b/i;
// Where the words say the energy comes from. null: from something unknown. { none: true }: nothing hot was named or seen.
export function sourceOf(t, near, folk) {
  if (/\b(?:fires?|flames|blaze|wildfire|burning (?:woods|forest|trees))\b/i.test(t) && !/\b(?:stove|oven|forge|furnace|brazier|torch|lantern|lamp|candle|hearth|bonfire|campfire)\b/i.test(t) && ABLAZE.test(near)) return WILD;
  const other = fromWhom(t, near, folk); if (other) return other;
  const want = SOURCES.find(([r]) => r.test(t) && r.test(near)) || SOURCES.find(([r]) => r.test(t)) || (/\bfrom\b/.test(t) ? null : SOURCES.find(([r]) => r.test(near)));
  if (!want) return /\bfrom\b/.test(t) ? null : { none: true };
  // "The fire" may well be the one in a stove.
  const there = want[0].test(near) ? want : SOURCES.indexOf(want) < 2 ? SOURCES.slice(0, 2).find(([r]) => r.test(near)) : null;
  return there ? there[1] : { none: true };
}
const ASKS = /\b(?:(?:re)?fill|(?:re)?charge|top (?:it |them )?(?:off|up))\b|\b(?:extract|draw|pull|take|drain|absorb|siphon|suck|soak|move|put)\w*\b.*\b(?:energy|heat|warmth|joules?|fires?|flames)\b/i;

/* null if the words ask for no filling. "near" is what has been seen lately, so nothing is drawn from a fire that is not there. */
export function fillOf(w, text, near = '', folk = []) {
  const t = String(text || '').toLowerCase(), gems = w.gems || [];
  if (/\b(?:enchant\w*|imbue\w*|capacity|room for)\b/.test(t)) return null;      // that is about how much a stone can hold
  // Taking energy out of something is filling only if a gem is to be filled, or the words say from what.
  if (!/\b(?:(?:re)?fill\w*|(?:re)?charg\w*|top)\b/.test(t) && !/\b(?:from|out of|drain\w*|off)\b/.test(t)
    && !/\b(?:absorb|draw|pull|take|siphon|suck|soak)\w*\b.*\b(?:energy|heat|warmth|fires?|flames)\b.*\b(?:in|into|to)\b.*\b(?:gems?|gemstone|jewel|stone)\b/.test(t)) return null;
  if (!ASKS.test(t) || !gems.length || /^\s*(?:i\s+)?(?:tell|ask|say|order|command)\b/.test(t)) return null;
  if (/\b(?:their|his|her)\s+(?:own\s+)?(?:\w+\s+){0,2}(?:gems?|stones?)\b/.test(t) && !/\bmy\b/.test(t)) return null;      // a friend's own stone
  const all = /\b(gems|all (?:my |the )?(?:stones|gems))\b/.test(t), last = /\b(it|them|that)\b/.test(t) && /\b(?:(?:re)?fill\w*|(?:re)?charg\w*|top)\b/.test(t) && gems.find(g => g.id === w.lastEnch?.id);
  if (!all && !last && !/\b(gem|gemstone|jewel|stone)\b/.test(t)) return null;
  const named = gems.filter(g => new RegExp(`\\b${g.name.toLowerCase().replace(/^(a|an|the) /, '')}`).test(t));
  const by = gems.slice().sort((a, b) => b.cap - b.held - (a.cap - a.held));
  const chosen = named.length ? named : all ? gems : [last || by[0]];
  const source = sourceOf(t, near, folk); return !source ? null : source.none ? { none: true } : { gems: chosen, source };
}

export const roomIn = gems => n2(gems.reduce((n, g) => n + Math.max(0, g.cap - g.held), 0));

/* Two parts: how much room there is, then how far the source must cool to give that much. */
export function fillSteps(gems, src, whose = 'your gems') {
  const room = roomIn(gems), per = src.mass * src.c, take = Math.min(room, per * src.most), drop = Number((take / per).toPrecision(3)), num = n => n.toLocaleString('en-US', { maximumFractionDigits: 6 }), tiny = drop < 0.1, big = Number((take / per * (tiny ? 1000 : 1)).toPrecision(3)), unit = tiny ? 'thousandths of a degree' : 'degrees', names = gems.length > 1 ? whose : gems[0].name;
  const facts = gems.map(g => `${g.name} holds ${g.held} of ${g.cap} joules`);
  const first = { facts, say: 'First find the room left inside.', eq: null, ask: gems.length > 1 ? 'How many joules of room are there altogether?' : 'How many joules of room are left?', unit: 'joules', answer: room, found: `There is room for ${room} joules`, hint: 'Take what each gem holds from what it can hold.' };
  const enough = take === room;
  const second = { facts: [enough ? `${names} can take ${room} joules` : `${src.name} can spare only ${take} joules`, `${src.name}: ${num(src.mass)} kg, heat number ${num(src.c)}`], say: 'Energy = weight × heat number × degrees of change.', eq: `${take} = ${src.mass} × ${src.c} × change`, ask: `How many ${unit} will ${src.name} cool? (${tiny ? 'One decimal place' : 'Two decimal places'} is close enough.)`, unit, answer: Math.max(big, 0.01), found: `${src.name.replace(/^./, c => c.toUpperCase())} cools ${num(big)} ${unit}`, hint: `${num(src.mass)} times ${num(src.c)} is ${num(per)}. Divide ${num(take)} by that.${tiny ? ' That is degrees. Times 1,000 makes it thousandths.' : ''}` };
  return { steps: [first, second], take, drop };
}

export function pour(w, job) {
  let left = job.take; const got = [];
  for (const id of job.ids) { const g = w.gems.find(x => x.id === id); if (!g) continue; const n = n2(Math.min(left, g.cap - g.held)); if (n <= 0) continue; g.held = n2(g.held + n); left = n2(left - n); got.push(g); }
  // What the storyteller is told when it was somebody's warmth.
  const felt = job.drop < 0.1 ? 'That is far too little to feel: at most a breath of cool where the hand lies. They are not hurt or weakened at all' : 'They feel a real chill and shiver for a while, and are not hurt';
  const note = job.alive ? `The hero drew exactly ${job.take} joules of warmth out of ${job.source} by touch, just enough for the gems and no more. ${job.source} is ${job.drop.toLocaleString('en-US', { maximumFractionDigits: 6 })} of a degree cooler. ${felt}. ${got.map(g => `${g.name} now holds ${g.held} of ${g.cap}`).join('. ')}. The gems glow as they fill. Then tell everything else the hero meant to do in the same breath, a look or a word, and how ${job.source} and the others take it.` : '';
  const after = job.drop >= 100 ? 'goes dark and cold' : job.drop >= 10 ? 'gutters, and is plainly cooler' : 'dips and recovers, barely any cooler';
  const out = job.wild ? `The hero drew ${job.take} joules of heat out of the burning woods into ${got.map(g => g.name).join(' and ')}. That takes the whole fire with it: every flame dies, the wood goes dark and only warm smoke is left. Everyone the fire threatened is safe, and the trouble here is over. Show the people's joy. ${got.map(g => `${g.name} now holds ${g.held} of ${g.cap}`).join('. ')}.` : note;
  return { note: out, story: `The heat comes to you in one long, even wave. ${line(job.source, 40).replace(/^./, c => c.toUpperCase())} ${after}.`, news: got.map(g => `${g.name} now holds ${g.held} of ${g.cap} joules.`) };
}

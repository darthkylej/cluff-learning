// Filling a gem from something hot. The rules move the energy; the storyteller only describes it.
const line = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const n2 = x => Math.round(x * 100) / 100;
// What can be drawn on: its weight, its heat number, and how many degrees it can give up.
const SOURCES = [
  [/\b(stove|oven|forge|furnace)\b/i, { name: 'the iron stove', match: 'stove|oven|forge|furnace', mass: 120, c: 450, most: 300 }],
  [/\b(fireplace|hearth|bonfire|campfire|cook ?fire|fire|embers|coals)\b/i, { name: 'the fire and its stones', match: 'fireplace|hearth|fire|embers|coals', mass: 400, c: 800, most: 200 }],
  [/\bbrazier\b/i, { name: 'the iron brazier', match: 'brazier', mass: 30, c: 450, most: 400 }],
  [/\btorch(es)?\b/i, { name: 'the torch', match: 'torch', mass: 1, c: 1000, most: 500 }],
  [/\b(lantern|lamp)\b/i, { name: 'the lantern', match: 'lantern|lamp', mass: 0.5, c: 500, most: 200 }],
  [/\bcandle\b/i, { name: 'the candle', match: 'candle', mass: 0.05, c: 2000, most: 100 }],
];
const ASKS = /\b(?:(?:re)?fill|(?:re)?charge|top (?:it |them )?(?:off|up))\b|\b(?:extract|draw|pull|take|drain|absorb|siphon|move|put)\w*\b.*\b(?:energy|heat|warmth|joules?)\b/i;

/* null if the words ask for no filling. "near" is what has been seen lately, so nothing is drawn from a fire that is not there. */
export function fillOf(w, text, near = '') {
  const t = String(text || '').toLowerCase(), gems = w.gems || [];
  if (!ASKS.test(t) || !gems.length) return null;
  const all = /\b(gems|all (?:my |the )?(?:stones|gems))\b/.test(t), last = /\b(it|them|that)\b/.test(t) && gems.find(g => g.id === w.lastEnch?.id);
  if (!all && !last && !/\b(gem|gemstone|jewel|stone)\b/.test(t)) return null;
  const named = gems.filter(g => new RegExp(`\\b${g.name.toLowerCase().replace(/^(a|an|the) /, '')}`).test(t));
  const by = gems.slice().sort((a, b) => b.cap - b.held - (a.cap - a.held));
  const chosen = named.length ? named : all ? gems : [last || by[0]];
  // "Fill it from the river" or "from the horse" is left to the ordinary rules of mathemagics.
  const want = SOURCES.find(([r]) => r.test(t)) || (/\bfrom\b/.test(t) ? null : SOURCES.find(([r]) => r.test(near)));
  if (!want) return /\bfrom\b/.test(t) ? null : { none: true };
  // "The fire" may well be the one in a stove.
  const there = want[0].test(near) ? want : SOURCES.indexOf(want) < 2 ? SOURCES.slice(0, 2).find(([r]) => r.test(near)) : null;
  return there ? { gems: chosen, source: there[1] } : { none: true };
}

export const roomIn = gems => n2(gems.reduce((n, g) => n + Math.max(0, g.cap - g.held), 0));

/* Two parts: how much room there is, then how far the source must cool to give that much. */
export function fillSteps(gems, src) {
  const room = roomIn(gems), per = src.mass * src.c, take = Math.min(room, per * src.most), drop = n2(take / per), names = gems.length > 1 ? 'your gems' : gems[0].name;
  const facts = gems.map(g => `${g.name} holds ${g.held} of ${g.cap} joules`);
  const first = { facts, say: 'First find the room left inside.', eq: null, ask: gems.length > 1 ? 'How many joules of room are there altogether?' : 'How many joules of room are left?', unit: 'joules', answer: room, found: `There is room for ${room} joules`, hint: 'Take what each gem holds from what it can hold.' };
  const enough = take === room;
  const second = { facts: [enough ? `${names} can take ${room} joules` : `${src.name} can spare only ${take} joules`, `${src.name}: ${src.mass} kg, heat number ${src.c}`], say: 'Energy = weight × heat number × degrees of change.', eq: `${take} = ${src.mass} × ${src.c} × change`, ask: `How many degrees will ${src.name} cool? (Two decimal places is close enough.)`, unit: 'degrees', answer: Math.max(drop, 0.01), found: `It cools ${drop} degrees`, hint: `Multiply ${src.mass} by ${src.c}, then divide ${take} by that.` };
  return { steps: [first, second], take, drop };
}

export function pour(w, job) {
  let left = job.take; const got = [];
  for (const id of job.ids) { const g = w.gems.find(x => x.id === id); if (!g) continue; const n = n2(Math.min(left, g.cap - g.held)); if (n <= 0) continue; g.held = n2(g.held + n); left = n2(left - n); got.push(g); }
  const after = job.drop >= 100 ? 'goes dark and cold' : job.drop >= 10 ? 'gutters, and is plainly cooler' : 'dips and recovers, barely any cooler';
  return { story: `The heat comes to you in one long, even wave. ${line(job.source, 40).replace(/^./, c => c.toUpperCase())} ${after}.`, news: got.map(g => `${g.name} now holds ${g.held} of ${g.cap} joules.`) };
}

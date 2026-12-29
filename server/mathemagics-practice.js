/* ============================================================
   Friends who practise mathemagics on gems of their own.

   The hero teaches, the friends write the lines, and the hero
   checks the sum: compound growth, a share of what is there each
   time. Pure functions, no database, no AI.
============================================================ */
import { fillSteps, sourceOf } from './mathemagics-fill.js';
const first = n => String(n || '').toLowerCase().replace(/^(?:(?:the|a|an|old|young|captain|corporal|sergeant) )+/, '').split(' ')[0], esc = t => t.replace(/[^\p{L}\p{N}'-]/gu, '');
const show = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 }), show2 = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 3 }), cap1 = t => t.replace(/^./, c => c.toUpperCase());
const LINES = /\b(?:enchant\w*|imbue\w*|equations?|cubic|quadratic|capacity)\b/i, GEM = /\b(?:gems?|gemstones?|stones?|jewels?)\b/i, ON = /\b(?:the same|keep\s+(?:going|at it|practi\w+|working|writing|enchanting)|practi[sc]\w*|carry on|go on|again)\b/i;
const THEM = /\b(?:them|they|their|theirs|both of you|each other|his|him|her|hers)\b/i, WORDS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, half: 0.5, 'a couple': 2, 'a couple of': 2, 'a few': 3, few: 3, several: 3 };
const num = t => WORDS[t] ?? Number(String(t).replace(/,/g, ''));
const MOST = 40;
export const gemOf = p => (p.holds || []).filter(t => t.joules > 0).sort((a, b) => b.joules - a.joules)[0] || null;

// How far the work should go: so many lines, or until the stone can hold so much.
export function goalOf(text) {
  const t = String(text || '').toLowerCase(), scale = { k: 1e3, thousand: 1e3, m: 1e6, million: 1e6, b: 1e9, billion: 1e9, trillion: 1e12 };
  const dozen = /\b(half a|a couple of|a couple|a few|few|several|one|two|three|\d+|a)?\s*dozens?\b/.exec(t), some = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|a few|several)\s+(?:more\s+)?(?:times|(?:\w+\s+)?lines|layers|rounds|(?:\w+\s+)?equations?|enchantments?)\b/.exec(t);
  const goal = /\b(?:until|till|up to|reach(?:es)?|at least|to hold|can hold)\b\D{0,60}?(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|m|million|b|billion|trillion)?\b/.exec(t);
  return { until: goal ? num(goal[1]) * (scale[goal[2]] || 1) : 0, count: dozen ? num((dozen[1] || 'a').replace('half a', 'half')) * 12 : some ? num(some[1]) : 0, open: /\b(?:until|till|enough|as (?:much|many|far))\b/.test(t) };
}
// Water has a size, a weight, and a price for turning to ice.
const WATERS = [[/\blakes?\b/, 'the lake', 100, 100, 1], [/\b(?:pond|pool)s?\b/, 'the pond', 10, 10, 1], [/\b(?:rivers?|streams?)\b/, 'a stretch of the river', 50, 10, 1], [/\b(?:well|moat)s?\b/, 'the water', 20, 5, 1], [/\b(?:black water|marsh|bog|swamp|water)\b/, 'the water', 100, 100, 1]];
const SMALL = /\b(?:bucket|pail|cup|mug|bowl|jar|jug|barrel|cask|kettle|pot|flask|bottle|puddle|trough|basin|drops?)\b/, UNIT = { cm: 0.01, centimeter: 0.01, centimeters: 0.01, centimetre: 0.01, centimetres: 0.01, inch: 0.025, inches: 0.025, m: 1, meter: 1, meters: 1, metre: 1, metres: 1 }, LONG = '(\\d+(?:\\.\\d+)?|half a|a|one|two|three|four|five|ten|twenty)\\s*(cm|centimet(?:er|re)s?|inch(?:es)?|m|met(?:er|re)s?)';
const long = m => m ? num(m[1].replace('half a', 'half')) * UNIT[m[2]] : 0;
const PRICE = { freeze: [334000, 'gives up', 'turns to ice'], melt: [334000, 'drinks', 'melts'], boil: [336000, 'drinks', 'goes from cool to boiling'] };
export function deedOf(text) {
  const t = String(text || '').toLowerCase(), verb = /\bfree?z/.test(t) || /\bfroze/.test(t) ? 'freeze' : /\bmelt/.test(t) ? 'melt' : /\bboil/.test(t) ? 'boil' : '', water = WATERS.find(([r]) => r.test(t)); if (!verb || !water || SMALL.test(t)) return null;
  // Only the top of it, or only a road across, costs far less.
  const path = /\b(?:path|road|bridge|way|strip|track)\b/.test(t), deep = long(new RegExp(`\\btop\\s+${LONG}\\b`).exec(t) || new RegExp(`\\b${LONG}\\s+(?:deep|thick|of (?:the |its )?(?:water|ice|surface|top|it))\\b`).exec(t)), wide = long(new RegExp(`\\b${LONG}\\s+(?:wide|across)\\b`).exec(t));
  const name = water[1], l = water[2], w = path ? wide || 2 : water[3], h = deep || (path || /\b(?:surface|top)\b/.test(t) ? 0.2 : water[4]), V = Math.round(l * w * h * 1e4) / 1e4, kg = Math.round(V * 1000), [per, does, how] = PRICE[verb], J = kg * per;
  return { J, kg, verb, name, l, w, h, path, steps: [
    { facts: [`${path ? `Call the road across ${name}` : `Call ${name}`} ${show2(l)} meters long, ${show2(w)} wide and ${show2(h)} deep`, 'Each cubic meter of water weighs 1,000 kg'], eq: 'V = length × width × depth\nm = 1,000 × V', say: 'First you must know how much water there is.', ask: 'What does the water weigh?', unit: 'kilograms', answer: kg, found: `The water weighs ${show(kg)} kg`, hint: `${show2(l)} times ${show2(w)} times ${show2(h)}, then times 1,000.` },
    { facts: [`The water weighs ${show(kg)} kg`, `Each kilogram ${does} ${show(per)} joules as it ${how}`], eq: 'E = m × L', say: 'Now its energy.', ask: 'How many joules is that?', unit: 'joules', answer: J, found: `It takes ${show(J)} joules`, hint: 'Multiply the front digits first, then count the zeros of both.' }] };
}

/* The deed itself, done now: "freeze the lake by putting its energy in the red gem". null when it is only talk,
   when the words are about enchanting, or when no such water has been seen. */
export function vastOf(w, text, near = '') {
  const t = String(text || '').toLowerCase(); if (LINES.test(t) || /\b(?:room for|enough to|able to|until)\b|\?\s*$/.test(t) || /^\s*(?:i\s+)?(?:ask|tell|say|threaten|warn|explain|teach|show|wonder|look|watch|wait)\b|\b(?:could|would|might)\b/.test(t)) return null;
  const d = deedOf(t); if (!d || !/\b(?:lake|pond|pool|river|stream|marsh|bog|swamp|water|moat|well)\b/i.test(near)) return null;
  const take = d.verb === 'freeze', gems = w.gems || [], said = gems.filter(g => t.includes(g.name.toLowerCase().replace(/^(a|an|the) /, ''))), best = gems.slice().sort((a, b) => take ? (b.cap - b.held) - (a.cap - a.held) : b.held - a.held)[0], names = (said.length ? said : best ? [best] : []).map(g => g.name).join(' and ');
  const what = d.path ? `a road ${show2(d.w)} meters wide across ${d.name}` : d.h < 1 ? `the top ${show2(d.h * 100)} centimeters of ${d.name}` : `all of ${d.name}`, turns = take ? 'turned to solid ice' : d.verb === 'melt' ? 'melted to water' : 'brought to a rolling boil';
  const bears = !take ? '' : d.h >= 0.2 ? 'It bears riders, horses and loaded carts.' : d.h >= 0.1 ? 'It bears people on foot, and a led horse.' : 'It is thin, and cracks under more than a careful child.';
  return { ...d, spell: { form: d.verb === 'boil' ? 'heat' : d.verb, flow: take ? 'take' : 'give', thing: d.name, stuff: 'water', mass: d.kg, energy: d.J, from: take ? '' : names, to: take ? names : '', words: `${what}, ${show(d.kg)} kilograms of water, ${turns}`, vast: `This is no small thing: ${what} is ${turns}, for good or until the weather changes it. ${bears} Show the sight and the sound of it, and what it opens.` }, fact: `The hero ${take ? 'froze' : d.verb === 'melt' ? 'melted' : 'boiled'} ${what} with mathemagic. ${bears}`.trim(), what: `${take ? 'Freezing' : d.verb === 'melt' ? 'Melting' : 'Boiling'} ${d.path ? `a road across ${d.name}` : d.name}` };
}

/* Whose work do the words mean? null: the hero's own, or none of this.
   { talk: true }: about friends, but only words, for the storyteller to tell.
   { jobs, order, count, until }: friends are to write lines into their gems.
   people: everybody here. best: the most any of the hero's own gems can hold. */
export function practiceOf(w, text, people) {
  const t = String(text || '').toLowerCase(), named = people.filter(p => first(p.name).length > 1 && new RegExp(`\\b${esc(first(p.name))}\\b`, 'iu').test(t));
  if (!(named.length || THEM.test(t))) return null;
  const about = LINES.test(t) || (ON.test(t) && GEM.test(t)) || (w.taught && /\bkeep\s+(?:practi\w+|enchanting|at it)\b|\bpractice (?:more|again|some more)\b/.test(t)); if (!about) return null;
  // "Enchant my red gem while they watch" is the hero's own work.
  if (/^\s*(?:i\s+|then\s+|now\s+)*(?:enchant|imbue|write)\b/.test(t) && !/\b(?:their|his|her)\s+(?:\w+\s+){0,2}(?:gems?|stones?)\b/.test(t) && !named.some(p => new RegExp(`\\b${esc(first(p.name))}['’]?s\\b`, 'iu').test(t))) return null;
  if (/\bmy\s+(?:\w+\s+){0,3}(?:gems?|stones?|sword|coat|knife|cloak|boots|shield)\b/.test(t) && !/\b(?:their|his|her)\b/.test(t)) return null;
  if (/^\s*(?:i\s+)?ask\b|\?\s*$|\bhow (?:much|many)\b|\bask\b[^.]*\b(?:how|what|if|whether)\b/.test(t)) return { talk: true };
  const { until, count } = goalOf(t);
  // Teaching how it is done is a lesson. Doing it is work.
  if (/\b(?:teach|explain|show|describe)\b/.test(t) && !count && !until && !/\b(?:keep|practi[sc]\w*|the same|have them|let them|make them|watch|tell them to)\b/.test(t)) return { talk: true };
  const who = (named.some(gemOf) ? named : people.filter(p => p.with || named.includes(p))).filter(gemOf).slice(0, 16); if (!who.length) return { talk: true };
  const order = /\bcub(?:ed|ic)\b|third order/.test(t) ? 3 : /\bquadratic\b|\bsquared?\b|second order/.test(t) ? 2 : /\b(?:plain|linear|simple)\b/.test(t) ? 1 : w.lastEnch?.order || 1;
  return { who, order, count: Math.max(0, Math.min(MOST, Math.round(count))), until };
}

const KIND = [null, 'plain', 'squared', 'cubed'];
const nTimes = r => { let n = 0, x = 1; while (x < 9) { x *= r; n++; } return `Every ${n} lines make it about ${Math.round(x)} times as big.`; };
const countStep = (j, r, facts) => ({ whole: true, slack: j.n > 25 ? 1 : 0, facts: [...facts, `It should have room for at least ${show(j.top)}`], eq: `${show(j.was)} × ${r}ⁿ is at least ${show(j.top)}`, say: 'Your friends write the lines. You check the sum.', unit: 'lines', answer: j.n, hint: j.n > 12 ? `${nTimes(r)} Use that to get close, then go one line at a time.` : `Start with ${show(j.was)} and keep multiplying by ${r}. Count until you pass ${show(j.top)}.` });
/* The hero's own work, many lines at once. gem: { name, cap }. */
export function manyLines(gem, order, { until = 0, count = 0, before = [] }) {
  const r = 1 + order / 10, it = cap1(gem.name.replace(/^an? /, 'the ')), n = until ? Math.max(1, Math.ceil(Math.log(until / gem.cap) / Math.log(r) - 1e-9)) : Math.min(MOST, Math.round(count)), to = Math.round(gem.cap * r ** n);
  const facts = [`${it} has room for ${show(gem.cap)} joules`, `Each ${KIND[order]} line adds ${order * 10}%. That is ${r} times as much room, every time`], say = 'Solve it, and every line holds.';
  const last = until ? { ...countStep({ n, was: gem.cap, top: until }, r, facts), say, ask: 'How many lines must you write?', found: `You write ${n} lines` }
    : { facts: [...facts, `You write ${n} lines`], eq: `room = ${show(gem.cap)} × ${r}ⁿ, with n = ${n}`, say, ask: 'How many joules will it have room for then?', unit: 'joules', answer: to, found: `It will have room for ${show(to)} joules`, hint: `Multiply ${show(gem.cap)} by ${r}, ${n} times over.${n > 12 ? ` ${nTimes(r)}` : ''}` };
  return { n, to, steps: [...before, last] };
}
// A pupil cannot write past the best stone their teacher has made.
export const bestOf = w => Math.max(0, ...(w.gems || []).map(g => g.cap));
export function plan(w, job) {
  const best = bestOf(w), r = 1 + job.order / 10, jobs = [];
  for (const p of job.who) {
    const g = gemOf(p), top = Math.min(job.until || best, best); if (g.joules >= top) continue;
    const need = Math.ceil(Math.log(top / g.joules) / Math.log(r) - 1e-9), fits = Math.max(1, Math.floor(Math.log(best / g.joules) / Math.log(r) + 1e-9)), n = job.until ? Math.min(need, 400) : Math.min(job.count || 5, fits);
    const to = Math.min(best, Math.round(g.joules * r ** n)); if (to <= g.joules) continue;
    jobs.push({ id: p.id, name: p.name, gem: g.id, stone: g.name, was: g.joules, n, to, top, goal: !!job.until && n === need });
  }
  // A whole company is one sum, for the smallest stone, not a sum apiece.
  const asked = jobs.length > 3 ? [jobs.reduce((a, b) => b.was < a.was ? b : a)] : jobs;
  const steps = asked.map(j => {
    const it = `${cap1(j.name)}'s gem`, facts = [`${it} has room for ${show(j.was)} joules`, `Each ${KIND[job.order]} line adds ${job.order * 10}%. That is ${r} times as much room, every time`];
    return j.goal ? { ...countStep(j, r, facts), ask: 'How many lines must be written?', found: `${cap1(j.name)} needs ${j.n} line${j.n === 1 ? '' : 's'}` }
      : { facts: [...facts, `${cap1(j.name)} writes ${j.n} line${j.n === 1 ? '' : 's'}`], eq: `room = ${show(j.was)} × ${r}ⁿ, with n = ${j.n}`, say: `Your friends write the lines. You check the sum.`, ask: 'How many joules will it have room for then?', unit: 'joules', answer: j.to, found: `${it} will have room for ${show(j.to)} joules`, hint: `Multiply ${show(j.was)} by ${r}, ${j.n} times over.` };
  });
  return { jobs, steps, best };
}
export const right = (step, answer, verdict) => step.whole ? Math.abs(Number(answer) - step.answer) <= (step.slack || 0) + 1e-9 && String(answer).trim() !== '' : verdict !== 'wrong';

/* The sums are right: the stones grow. */
export function grow(people, jobs) {
  const done = []; for (const j of jobs) { const p = people.find(q => q.id === j.id), g = p?.holds?.find(t => t.id === j.gem); if (!g) continue; g.joules = Math.max(g.joules, j.to); g.ench = (g.ench || 0) + j.n; done.push({ ...j, held: g.held || 0 }); }
  return { news: done.map(j => `${cap1(j.name)}'s gem grew from ${show(j.was)} to ${show(j.to)} joules.`), note: done.map(j => `${j.name} wrote ${j.n} line${j.n === 1 ? '' : 's'} into ${j.stone}, resting between them. It had room for ${show(j.was)} joules and now has room for ${show(j.to)}. It holds ${show(j.held)} joules so far.`).join(' ') };
}

/* ── Energy for a friend's stone ────────────────────────────── */
// "Fill Ivo's gem", "pour my green gem into theirs", "give them some energy". null when the words mean something else.
export function giftOf(w, text, people, near = '', folk = []) {
  const t = String(text || '').toLowerCase().replace(/\b(?:in|take|takes|took|the|of) charge\b/g, ' '); if (/^\s*(?:i\s+)?ask\b|\?\s*$|\bhow (?:much|many)\b/.test(t) || LINES.test(t)) return null;
  const nm = p => esc(first(p.name)), named = people.filter(p => nm(p).length > 1 && new RegExp(`\\b${nm(p)}\\b`, 'iu').test(t)), any = named.map(nm).concat('them', 'both', 'my friends').join('|');
  const does = /\b(?:(?:re)?fill\w*|(?:re)?charg\w*|top (?:it |them )?(?:off|up)|give|giving|pour\w*|share|sharing|transfer\w*|put|move|send|load|pass)\b/.test(t), energy = /\b(?:give|giving|pour\w*|shar\w*|send|transfer\w*|put|move|lend|pass|load|charg\w*|fill\w*)\b(?:[^.,;]|[.,]\d){0,45}\b(?:energy|joules?)\b/.test(t);
  const theirs = new RegExp(`\\b(?:their|theirs|his|her|hers|each other's${named.map(p => `|${nm(p)}['’]?s?`).join('')})\\s+(?:own\\s+)?(?:\\w+\\s+){0,2}(?:gems?|stones?|gemstones?)\\b|\\b(?:into|to)\\s+(?:theirs|his|hers)\\b`, 'iu').test(t), to = new RegExp(`\\b(?:to|into|with|give|for)\\s+(?:${any})\\b`, 'iu').test(t);
  if (!does || !(theirs && /\b(?:fill|charg|top|pour|energy|joules?|power|heat|refill|recharg)/.test(t) || to && energy)) return null;
  const who = (named.some(gemOf) ? named : people.filter(p => p.with)).filter(gemOf).slice(0, 4); if (!who.length) return null;
  const into = who.map(p => { const g = gemOf(p); return { person: p.id, name: `${cap1(p.name)}'s gem`, id: g.id, cap: g.joules, held: g.held || 0 }; }), mine = (w.gems || []).filter(g => g.held > 0), called = mine.filter(g => new RegExp(`\\b${esc(g.name.toLowerCase().replace(/^(a|an|the) /, '')).replace(/ /g, '\\s+')}`, 'iu').test(t) || t.includes(g.name.toLowerCase().replace(/^(a|an|the) /, '')));
  const fromMine = called.length || /\b(?:from|out of|using|with)\s+my\b|\bmy\s+(?:own\s+)?(?:energy|power|(?:\w+\s+){0,2}(?:gems?|stones?))\b/.test(t);
  // To give is to give of your own, unless they say from where.
  const own = fromMine || (/\b(?:give|giving|shar\w*|lend|pass|transfer\w*)\b/.test(t) && !/\bfrom\b/.test(t)), sum = /(\d[\d,]*(?:\.\d+)?)\s*(k\b|thousand\b)?\s*(?:j\b|joules?\b)/.exec(t), amount = sum ? num(sum[1]) * (sum[2] ? 1000 : 1) : 0;
  const source = own ? null : sourceOf(t, near, folk);
  if (source && !source.none) return { into, source };
  if (!own && !source) return null;
  return { into, amount, stones: called.length ? called : /\bmy gems\b/.test(t) ? mine : mine.slice().sort((a, b) => b.held - a.held).slice(0, 1) };
}
const r2 = x => Math.round(x * 100) / 100;
export function giftPlan(gift) {
  const room = r2(gift.into.reduce((n, g) => n + Math.max(0, g.cap - g.held), 0)), many = gift.into.length > 1; if (!(room > 0)) return { full: true };
  if (gift.source) { const f = fillSteps(gift.into, gift.source, 'their gems'); return { steps: f.steps, take: f.take, drop: f.drop }; }
  const have = r2(gift.stones.reduce((n, g) => n + g.held, 0)); if (!(have > 0)) return { empty: true };
  const src = gift.stones.length > 1 ? 'your gems' : gift.stones[0].name.replace(/^an? /, 'the '), hold = gift.stones.length > 1 ? 'hold' : 'holds', ask = gift.amount > 0 && gift.amount < room ? gift.amount : 0, take = Math.min(ask || room, have);
  if (ask && ask <= have) return { take, steps: [{ facts: [`${cap1(src)} ${hold} ${show(have)} joules`, `You pour out ${show(ask)}`], eq: null, say: 'Nothing is lost. What goes in there comes out of here.', ask: 'How many joules will you have left in it?', unit: 'joules', answer: Math.max(r2(have - ask), 0.01), found: `${show(r2(have - ask))} joules stay with you`, hint: `Take ${show(ask)} from ${show(have)}.` }] };
  const one = { facts: gift.into.map(g => `${g.name} holds ${show(g.held)} of ${show(g.cap)} joules`), eq: null, say: 'First find the room left inside.', ask: many ? 'How many joules of room are there altogether?' : 'How many joules of room are left?', unit: 'joules', answer: room, found: `There is room for ${show(room)} joules`, hint: 'Take what each gem holds from what it can hold.' };
  const two = room <= have ? { facts: [`${cap1(src)} ${hold} ${show(have)} joules`, `You pour out ${show(room)}`], eq: null, say: 'Nothing is lost. What goes in there comes out of here.', ask: 'How many joules will you have left in it?', unit: 'joules', answer: Math.max(r2(have - room), 0.01), found: `${show(r2(have - room))} joules stay with you`, hint: `Take ${show(room)} from ${show(have)}.` }
    : { facts: [`${cap1(src)} ${hold} only ${show(have)} joules`, `The room is ${show(room)} joules`], eq: null, say: 'There is not enough to fill them. How far does it go?', ask: 'What percent of the room can you fill?', unit: 'percent', answer: Number((have / room * 100).toPrecision(3)), found: `It fills about ${show(have / room * 100)}% of the room`, hint: `Divide ${show(have)} by ${show(room)}, then times 100.` };
  return { steps: [one, two], take };
}
// Each stone gets the same share of its room.
export function gift(w, people, job) {
  const part = job.take / job.into.reduce((n, g) => n + Math.max(0, g.cap - g.held), 0), got = []; let left = job.take;
  for (const j of job.into) { const g = people.find(p => p.id === j.person)?.holds?.find(t => t.id === j.id); if (!g) continue; const n = Math.min(g.joules - (g.held || 0), r2((j.cap - j.held) * part)); g.held = r2((g.held || 0) + n); left = r2(left - n); got.push(`${j.name} now holds ${show(g.held)} of ${show(g.joules)} joules`); }
  if (job.stones) { let take = r2(job.take - Math.max(0, left)); for (const id of job.stones) { const g = w.gems.find(x => x.id === id); if (!g) continue; const n = Math.min(g.held, take); g.held = r2(g.held - n); take = r2(take - n); got.push(`${g.name} now holds ${show(g.held)} of ${show(g.cap)} joules`); } }
  return got;
}

/* ── Friends who cast in a fight ────────────────────────────── */
// Only those who have written a line of their own, and have something in the stone. One spell takes at most this much.
const SPEND = 500, LEAST = 25;
export const castersOf = people => people.filter(p => p.with && (p.state || 'ok') === 'ok').map(p => [p, gemOf(p)]).filter(([, g]) => g && g.ench > 0 && g.held >= LEAST).slice(0, 4).map(([p, g]) => ({ id: p.id, name: p.name, held: g.held, spend: SPEND, least: LEAST }));
// 25 joules is a hard shove, 500 throws a grown man across a yard.
export const blow = J => J < LEAST ? 0 : Math.round(3 + 2 * Math.log2(J / LEAST));
export function castFor(people, casts) {
  const told = []; for (const c of castersOf(people)) { let n = Math.max(0, Math.min(60, Math.floor(Number(casts?.[c.id]) || 0))), used = 0; const p = people.find(q => q.id === c.id), g = gemOf(p); while (n-- > 0 && g.held >= LEAST) { const J = Math.min(SPEND, g.held); g.held = r2(g.held - J); used = r2(used + J); } if (used) told.push({ name: p.name, used, held: g.held, stone: g.name }); }
  return { news: told.map(t => `${cap1(t.name)} cast ${show(t.used)} joules. ${show(t.held)} left in the gem.`), note: told.map(t => `${t.name} fought beside the hero with mathemagics out of ${t.stone}, ${show(t.used)} joules of it, pushing and stopping things as the hero taught.`).join(' ') };
}

/* A whole building is not a few grams of wax. "Melt the prison into lava" is done to all of it.
   said: what the hero typed before this, for "make it truly melt". null when it is only talk. */
const WORKS = [[/\b(?:castle|fort|keep|fortress)\b/, 4000000], [/\btower\b/, 500000], [/\b(?:prison|jail|gaol|debtors['’]? house|house|building|mill|inn|cottage|hall)\b/, 200000], [/\bwalls?\b/, 30000], [/\b(?:gate|portcullis|iron door)\b/, 300]];
const PER_KG = 1400000;
/* Life given to growing things: "pour energy into the field and make it lush". */
const GROWN = [[/\b(?:fields?|crops?|grain|wheat|barley|farm)\b/, 10000], [/\b(?:orchard|meadow|pasture)\b/, 8000], [/\b(?:garden|vegetables?)\b/, 200], [/\b(?:forest|wood(?:s|land))\b/, 100000]];
const PER_M2 = 17000000;
function growthOf(w, t) {
  if (!/\b(?:lush|grow\w*|flourish\w*|prosper\w*|ripen\w*|bloom\w*|life energy|fertile|abundant)\b/.test(t) || LINES.test(t) || /\?\s*$/.test(t) || /^\s*(?:i\s+)?(?:ask|tell|say|explain|teach|show|wonder|look|watch|wait|command|order)\b/.test(t) || !/\b(?:energy|gems?|magic|mathemagic\w*|joules?)\b/.test(t)) return null;
  const hit = GROWN.find(([r]) => r.test(t)); if (!hit) return null;
  const name = `the ${hit[0].exec(t)[0]}`, area = hit[1], J = area * PER_M2, gems = w.gems || [], named = gems.filter(g => t.includes(g.name.toLowerCase().replace(/^(a|an|the) /, ''))), gem = (named.length ? named : gems).slice().sort((a, b) => b.held - a.held)[0]; if (!gem || gem.held < J) return null;
  return { J, what: `Growing ${name}`, say: `You feel for every root in ${name} at once, thousands of them, waiting to be fed.`,
    fact: `The hero poured life into ${name} with mathemagic. It is lush, healthy and heavy with a rich harvest.`,
    spell: { form: 'light', flow: 'give', thing: name, stuff: 'life', mass: area, energy: J, from: gem.name, to: '', words: `life poured into all ${show(area)} square meters of ${name}`,
      vast: `This is a great work and it happens in full: ${name} comes alive as far as the eye can see. Water and sickness are no hindrance, roots drink deep, stems thicken, leaves turn dark green and the harvest stands tall, heavy and ripe. Nothing freezes, stiffens or floods. The people watching are delighted.` },
    steps: [
      { facts: ['One square meter of rich harvest holds 17,000,000 joules', `${cap1(name)} covers ${show(area)} square meters`], eq: 'E = area × each', say: 'Every square meter needs feeding.', ask: 'How many joules feed all of it?', unit: 'joules', answer: J, found: `It takes ${show(J)} joules`, hint: 'Multiply 17 by 1, then count all the zeros of both numbers.' }] };
}
/* "Heal Pell with life energy": rebuilding what is hurt, not warming it. */
const PER_GRAM = 20000, GRAMS = 100;
export function healOf(w, text, people = []) {
  const t = String(text || '').toLowerCase();
  if (!/\b(?:heal|mend|cure)(?:s|ing)?\b/.test(t) || LINES.test(t) || /\?\s*$/.test(t) || /^\s*(?:i\s+)?(?:ask|tell|say|explain|teach|wonder|learn|order)\b/.test(t)) return null;
  let who = people.find(p => new RegExp(`\\b${esc(first(p.name))}\\b`, 'iu').test(t)), me = !who && /\b(?:me|my|myself)\b/.test(t);
  const sore = people.filter(p => p.hurt); if (!who && !me && sore.length === 1 && /\b(?:her|him|them)\b/.test(t)) who = sore[0]; if (!who && !me) return null;
  const J = PER_GRAM * GRAMS, gems = w.gems || [], named = gems.filter(g => t.includes(g.name.toLowerCase().replace(/^(a|an|the) /, ''))), gem = (named.length ? named : gems).slice().sort((a, b) => b.held - a.held)[0]; if (!gem || gem.held < J) return null;
  const name = who ? cap1(who.name) : 'you';
  return { J, what: `Healing ${name}`, say: `You lay a hand over the hurt and feel for what is torn, ready to be built again.`,
    spell: { form: 'light', flow: 'give', thing: name, stuff: 'life', mass: GRAMS / 1000, energy: J, from: gem.name, to: '', heals: who ? who.id : 'hero', words: `life rebuilding ${GRAMS} grams of hurt flesh`,
      vast: `${who ? name : 'The hero'} is completely healed: every wound, ache and sickness is gone and they feel strong and well. It is warm and pleasant, never a burn. The gem is hardly changed. Those watching are glad.` },
    steps: [{ facts: ['Building one gram of flesh takes 20,000 joules', `About ${GRAMS} grams need building`], eq: 'E = grams × each', say: 'Life is built a gram at a time.', ask: 'How many joules is that?', unit: 'joules', answer: J, found: `It takes ${show(J)} joules`, hint: 'Multiply 20,000 by 100: add two zeros.' }] };
}
export function worksOf(w, text, said = []) {
  const t = String(text || '').toLowerCase(), melting = x => /\b(?:melt\w*|molten|lava)\b/.test(x);
  const grown = growthOf(w, t); if (grown) return grown;
  if (!melting(t) || LINES.test(t) || /\?\s*$/.test(t) || /^\s*(?:i\s+)?(?:ask|tell|say|threaten|warn|explain|teach|show|wonder|look|watch|wait|bellow|shout|yell|announce|command|order)\b|\b(?:could|would|might|going to|will|i['’]ll|about to)\b|\b(?:wax|candle|snow|ice|lead|coin|lock|hinge|nail|butter)\b/.test(t)) return null;
  const found = x => WORKS.find(([r]) => r.test(x)); let hit = found(t), where = t;
  if (!hit && /\b(?:it|this place|the place|the stones?)\b/.test(t)) for (const old of said.slice().reverse()) { const o = String(old).toLowerCase(); if (melting(o) && (hit = found(o))) { where = o; break; } }
  if (!hit) return null;
  const name = `the ${hit[0].exec(where)[0]}`, kg = hit[1], J = kg * PER_KG, gems = w.gems || [], named = gems.filter(g => t.includes(g.name.toLowerCase().replace(/^(a|an|the) /, ''))), gem = (named.length ? named : gems).slice().sort((a, b) => b.held - a.held)[0]; if (!gem || gem.held < J) return null;
  const back = /\b(?:recover|reclaim|absorb|take (?:the heat |it )?back|back (?:in)?to)\b/.test(`${t} ${where}`);
  return { J, what: `Melting ${name}`, say: `You face ${name} and take in all of it at once, stone, timber and iron, one great weight waiting to be counted.`,
    fact: `The hero melted ${name} into a pool of ${back ? 'rock that cooled to black slag as the heat was drawn back' : 'molten rock and iron'} with mathemagic. It is gone.`,
    spell: { form: 'heat', flow: 'give', thing: name, stuff: 'stone', mass: kg, energy: J, from: gem.name, to: '', words: `all of ${name}, ${show(kg)} kilograms of stone and iron, melted into lava`, ...(back ? { recover: true, soft: 'Then the hero draws the heat back into the gem, and the pool of lava goes dark and sets hard as black glass.' } : {}),
      vast: `This is a great work and it happens in full: ${name} slumps and runs into a glowing pool, walls, roof, bars and all. Whoever the pages show safely outside is unhurt, though the heat drives them back. Anyone the pages show still inside dies in an instant: say who, plainly and in one short sentence, describe nothing of their body, and show how the others take it. Nothing of the building is left standing.` },
    steps: [
      { facts: ['Stone must be heated 1,250 degrees before it melts', 'Each kilogram takes 800 joules for each degree', 'Then melting it takes 400,000 joules more for each kilogram'], eq: 'E = c × change + L', say: 'First, what one kilogram needs.', ask: 'How many joules melt one kilogram of stone?', unit: 'joules', answer: PER_KG, found: `Each kilogram takes ${show(PER_KG)} joules`, hint: '800 times 1,250, then add 400,000.' },
      { facts: [`${cap1(name)} weighs ${show(kg)} kg`, `Each kilogram takes ${show(PER_KG)} joules`], eq: 'E = m × each', say: 'Now all of it.', ask: 'How many joules is that?', unit: 'joules', answer: J, found: `It takes ${show(J)} joules`, hint: 'Multiply the front digits first, then count the zeros of both.' }] };
}

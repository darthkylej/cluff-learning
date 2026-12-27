/* ============================================================
   Friends who practise mathemagics on gems of their own.

   The hero teaches, the friends write the lines, and the hero
   checks the sum: compound growth, a share of what is there each
   time. Pure functions, no database, no AI.
============================================================ */
const first = n => String(n || '').toLowerCase().replace(/^(?:(?:the|a|an|old|young|captain|corporal|sergeant) )+/, '').split(' ')[0], esc = t => t.replace(/[^\p{L}\p{N}'-]/gu, '');
const show = n => Number(n).toLocaleString('en-US', { maximumFractionDigits: 1 }), cap1 = t => t.replace(/^./, c => c.toUpperCase());
const LINES = /\b(?:enchant\w*|imbue\w*|equations?|cubic|quadratic|capacity)\b/i, GEM = /\b(?:gems?|gemstones?|stones?|jewels?)\b/i, ON = /\b(?:the same|keep\s+(?:going|at it|practi\w+|working|writing|enchanting)|practi[sc]\w*|carry on|go on|again)\b/i;
const THEM = /\b(?:them|they|their|theirs|both of you|each other|his|him|her|hers)\b/i, WORDS = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, fifteen: 15, twenty: 20, thirty: 30, half: 0.5, 'a couple': 2, 'a couple of': 2, 'a few': 3, few: 3, several: 3 };
const num = t => WORDS[t] ?? Number(String(t).replace(/,/g, ''));
const MOST = 40;
export const gemOf = p => (p.holds || []).filter(t => t.joules > 0).sort((a, b) => b.joules - a.joules)[0] || null;

/* Whose work do the words mean? null: the hero's own, or none of this.
   { talk: true }: about friends, but only words, for the storyteller to tell.
   { jobs, order, count, until }: friends are to write lines into their gems.
   people: everybody here. best: the most any of the hero's own gems can hold. */
export function practiceOf(w, text, people) {
  const t = String(text || '').toLowerCase(), named = people.filter(p => first(p.name).length > 1 && new RegExp(`\\b${esc(first(p.name))}\\b`, 'iu').test(t));
  if (!(named.length || THEM.test(t))) return null;
  const about = LINES.test(t) || (ON.test(t) && (GEM.test(t) || w.taught)); if (!about) return null;
  // "Enchant my red gem while they watch" is the hero's own work.
  if (/^\s*(?:i\s+|then\s+|now\s+)*(?:enchant|imbue|write)\b/.test(t) && !/\b(?:their|his|her)\s+(?:\w+\s+){0,2}(?:gems?|stones?)\b/.test(t) && !named.some(p => new RegExp(`\\b${esc(first(p.name))}['’]?s\\b`, 'iu').test(t))) return null;
  if (/\bmy\s+(?:\w+\s+){0,3}(?:gems?|stones?|sword|coat|knife|cloak|boots|shield)\b/.test(t) && !/\b(?:their|his|her)\b/.test(t)) return null;
  if (/^\s*(?:i\s+)?ask\b|\?\s*$|\bhow (?:much|many)\b/.test(t)) return { talk: true };
  const dozen = /\b(half a|a couple of|a couple|a few|few|several|one|two|three|\d+|a)?\s*dozens?\b/.exec(t), some = /\b(\d+|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|a few|several)\s+(?:more\s+)?(?:times|lines|layers|rounds|equations?|enchantments?)\b/.exec(t);
  const goal = /\b(?:until|till|up to|reach(?:es)?|at least)\b\D{0,60}?(\d[\d,]*(?:\.\d+)?)\s*(k\b|thousand\b)?/.exec(t), until = goal ? num(goal[1]) * (goal[2] ? 1000 : 1) : 0;
  const count = dozen ? num((dozen[1] || 'a').replace('half a', 'half')) * 12 : some ? num(some[1]) : 0;
  // Teaching how it is done is a lesson. Doing it is work.
  if (/\b(?:teach|explain|show|describe)\b/.test(t) && !count && !until && !/\b(?:keep|practi[sc]\w*|the same|have them|let them|make them|watch|tell them to)\b/.test(t)) return { talk: true };
  const who = (named.some(gemOf) ? named : people.filter(p => p.with || named.includes(p))).filter(gemOf).slice(0, 3); if (!who.length) return { talk: true };
  const order = /\bcub(?:ed|ic)\b|third order/.test(t) ? 3 : /\bquadratic\b|\bsquared?\b|second order/.test(t) ? 2 : /\b(?:plain|linear|simple)\b/.test(t) ? 1 : w.lastEnch?.order || 1;
  return { who, order, count: Math.max(0, Math.min(MOST, Math.round(count))), until };
}

const KIND = [null, 'plain', 'squared', 'cubed'];
// A pupil cannot write past the best stone their teacher has made.
export const bestOf = w => Math.max(0, ...(w.gems || []).map(g => g.cap));
export function plan(w, job) {
  const best = bestOf(w), r = 1 + job.order / 10, jobs = [];
  for (const p of job.who) {
    const g = gemOf(p), top = Math.min(job.until || best, best); if (g.joules >= top) continue;
    const need = Math.ceil(Math.log(top / g.joules) / Math.log(r) - 1e-9), fits = Math.max(1, Math.floor(Math.log(best / g.joules) / Math.log(r) + 1e-9)), n = job.until ? Math.min(need, MOST) : Math.min(job.count || 5, fits);
    const to = Math.min(best, Math.round(g.joules * r ** n)); if (to <= g.joules) continue;
    jobs.push({ id: p.id, name: p.name, gem: g.id, stone: g.name, was: g.joules, n, to, top, goal: !!job.until && n === need });
  }
  const steps = jobs.map(j => {
    const it = `${cap1(j.name)}'s gem`, facts = [`${it} has room for ${show(j.was)} joules`, `Each ${KIND[job.order]} line adds ${job.order * 10}%. That is ${r} times as much room, every time`];
    return j.goal ? { whole: true, facts: [...facts, `It should have room for at least ${show(j.top)}`], eq: `${show(j.was)} × ${r}ⁿ is at least ${show(j.top)}`, say: `Your friends write the lines. You check the sum.`, ask: 'How many lines must be written?', unit: 'lines', answer: j.n, found: `${cap1(j.name)} needs ${j.n} line${j.n === 1 ? '' : 's'}`, hint: `Start with ${show(j.was)} and keep multiplying by ${r}. Count until you pass ${show(j.top)}.` }
      : { facts: [...facts, `${cap1(j.name)} writes ${j.n} line${j.n === 1 ? '' : 's'}`], eq: `room = ${show(j.was)} × ${r}ⁿ, with n = ${j.n}`, say: `Your friends write the lines. You check the sum.`, ask: 'How many joules will it have room for then?', unit: 'joules', answer: j.to, found: `${it} will have room for ${show(j.to)} joules`, hint: `Multiply ${show(j.was)} by ${r}, ${j.n} times over.` };
  });
  return { jobs, steps, best };
}
export const right = (step, answer, verdict) => step.whole ? Math.abs(Number(answer) - step.answer) < 1e-9 && String(answer).trim() !== '' : verdict !== 'wrong';

/* The sums are right: the stones grow. */
export function grow(people, jobs) {
  const done = []; for (const j of jobs) { const p = people.find(q => q.id === j.id), g = p?.holds?.find(t => t.id === j.gem); if (!g) continue; g.joules = Math.max(g.joules, j.to); g.ench = (g.ench || 0) + j.n; done.push({ ...j, held: g.held || 0 }); }
  return { news: done.map(j => `${cap1(j.name)}'s gem grew from ${show(j.was)} to ${show(j.to)} joules.`), note: done.map(j => `${j.name} wrote ${j.n} line${j.n === 1 ? '' : 's'} into ${j.stone}, resting between them. It had room for ${show(j.was)} joules and now has room for ${show(j.to)}. It holds ${show(j.held)} joules so far.`).join(' ') };
}

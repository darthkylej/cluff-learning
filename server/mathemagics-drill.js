/* ============================================================
   The math the reader actually does. Pure functions.

   Actions: ten quick facts, small numbers, timed by the player's
   own past speed. Magic: one bigger problem, from the topics a
   parent has switched on, harder the bigger the spell.
============================================================ */
import { route, heldIn, gemRoom } from './mathemagics-core.js';

const int = (a, b, r) => a + Math.floor(r() * (b - a + 1));
const pick = (l, r) => l[Math.min(l.length - 1, Math.floor(r() * l.length))];
const num = n => Number(n).toLocaleString('en-US');

/* ── Quick facts ────────────────────────────────────────────── */
export const QUICK = 10;
const SIGNS = ['add', 'sub', 'mul', 'div'];
function all(op) {
  const out = [];
  if (op === 'mul' || op === 'div') for (let x = 2; x <= 12; x++) for (let y = 1; y <= 12; y++) out.push(op === 'mul' ? { op, a: x, b: y, answer: x * y } : { op, a: x * y, b: x, answer: y });
  if (op === 'add') for (let a = 2; a <= 18; a++) for (let b = 2; a + b <= 20; b++) out.push({ op, a, b, answer: a + b });
  if (op === 'sub') for (let a = 4; a <= 20; a++) for (let b = 2; b < a; b++) out.push({ op, a, b, answer: a - b });
  return out;
}
const median = l => l.length ? l.slice().sort((a, b) => a - b)[Math.floor(l.length / 2)] : 0;
/* stats: rows of math_fact_stats. ease: more than 1 gives more time, after hard going. */
export function drill(stats = [], { ease = 1, rand = Math.random, n = QUICK } = {}) {
  const known = new Map(stats.map(s => [`${s.op}:${s.a}:${s.b}`, s])), shaky = p => { const s = known.get(`${p.op}:${p.a}:${p.b}`); return !!s && s.streak < 2; };
  const limit = op => { const m = median(stats.filter(s => s.op === op && s.avg_ms > 0).map(s => s.avg_ms)); return Math.round(Math.max(4000, Math.min(14000, (m ? m * 1.8 + 1500 : 7500) * ease))); };
  const out = [], used = new Set(); let hard = 0; const first = int(0, 3, rand);
  while (out.length < n) {
    const op = SIGNS[(first + out.length) % 4], pool = all(op).filter(p => !used.has(`${p.op}:${p.a}:${p.b}`)), weak = pool.filter(shaky);
    // A few they are still learning, never a wall of them.
    const p = weak.length && hard < 3 && rand() < 0.6 ? (hard++, pick(weak, rand)) : pick(pool.filter(q => !shaky(q)), rand);
    used.add(`${p.op}:${p.a}:${p.b}`); out.push({ ...p, ms: limit(op) });
  }
  return out;
}
// Nine or ten of ten does it. Six to eight gets there, at a cost. Fewer mostly fails.
export const grade = (right, n = QUICK) => right >= Math.ceil(n * 0.9) ? 'good' : right >= Math.ceil(n * 0.6) ? 'rough' : 'fail';
export const easeAfter = (ease = 1, g) => Math.round(Math.max(0.8, Math.min(1.8, ease + (g === 'fail' ? 0.2 : g === 'rough' ? 0.08 : -0.05))) * 100) / 100;
export const HURT = { reflex: { good: 0, rough: 6, fail: 14 }, fight: { good: 0, rough: 10, fail: 24 } };

/* Math comes about once in five actions. quiet counts the actions since the last time. */
export const nextDue = (rand = Math.random) => int(3, 7, rand);
export const due = w => (w.quiet || 0) >= (w.due || 4);
export const mathed = (w, rand = Math.random) => { w.quiet = 0; w.due = nextDue(rand); };

/* ── Magic: one problem a spell ─────────────────────────────── */
export const TOPICS = {
  arithmetic: 'Arithmetic', percent: 'Fractions and percents', linear: 'Algebra: linear equations', quadratic: 'Algebra: quadratic equations', cubic: 'Algebra: cubic equations',
  angles: 'Geometry: angles', triangles: 'Geometry: triangle sides', trig: 'Trigonometry', calculus: 'Calculus',
};
export const topicsOf = list => { const t = (Array.isArray(list) ? list : []).filter(x => TOPICS[x]); return t.length ? t : ['arithmetic']; };
// The bigger the spell, the harder the question.
export const tierOf = joules => !(joules > 60) ? 1 : joules <= 5000 ? 2 : joules <= 1e7 ? 3 : 4;

const SUP = ['', 'x', 'x²', 'x³'];
// [a3, a2, a1, a0] highest first, written out.
function poly(c) {
  const d = c.length - 1; let s = '';
  c.forEach((k, i) => { const p = d - i; if (!k) return; const mag = Math.abs(k), body = p ? `${mag === 1 ? '' : mag}${SUP[p]}` : `${mag}`; s += s ? ` ${k < 0 ? '−' : '+'} ${body}` : `${k < 0 ? '−' : ''}${body}`; });
  return s || '0';
}
const sgn = v => v < 0 ? `− ${-v}` : `+ ${v}`;
const times = roots => roots.reduce((c, r) => { const out = c.concat(0); for (let i = 0; i < c.length; i++) out[i + 1] -= r * c[i]; return out; }, [1]);
const distinct = (n, lo, hi, r) => { const s = new Set(); while (s.size < n) { const v = int(lo, hi, r); if (v) s.add(v); } return [...s].sort((a, b) => a - b); };
const one = (eq, ask, answer, hint) => ({ eq, ask, answer, hint });
const roots = (eq, list, hint) => ({ eq, ask: list.length > 1 ? `Find every x. There are ${list.length}. Put commas between them.` : 'What is x?', answers: list, hint });

const MAKE = {
  arithmetic: [
    r => { const a = int(3, 12, r), b = int(3, 12, r), c = int(2, 20, r); return one(`${a} × ${b} + ${c} = ?`, 'What does it come to?', a * b + c, 'Multiply first, then add.'); },
    r => { const a = int(6, 12, r), b = int(6, 12, r), c = int(2, 5, r), d = int(2, 9, r); return one(`${a} × ${b} − ${c} × ${d} = ?`, 'What does it come to?', a * b - c * d, 'Do both multiplications before you subtract.'); },
    r => { const a = int(4, 12, r), b = int(3, 9, r), c = int(3, 12, r), d = int(2, 9, r), q = int(3, 12, r); return one(`(${a} + ${b}) × ${c} − ${d * q} ÷ ${d} = ?`, 'What does it come to?', (a + b) * c - q, 'Brackets first, then multiply and divide, then subtract.'); },
    r => { const a = int(5, 12, r), b = int(5, 12, r), c = int(3, 12, r), d = int(2, 8, r), e = int(2, 9, r); return one(`${a}² + ${b} × (${c} + ${d}) − ${e}² = ?`, 'What does it come to?', a * a + b * (c + d) - e * e, 'Brackets, then squares, then multiply, then add and subtract.'); },
  ],
  percent: [
    r => { const d = pick([2, 3, 4, 5, 6, 8], r), k = int(3, 12, r), n = int(1, d - 1, r); return one(`${n}/${d} of ${d * k} = ?`, 'What does it come to?', n * k, `Find 1/${d} first, then take it ${n} times.`); },
    r => { const p = pick([10, 20, 25, 50, 75], r), v = int(2, 12, r) * 20; return one(`${p}% of ${v} = ?`, 'What does it come to?', p * v / 100, 'Find 10% or 25% first and build from there.'); },
    r => { const p = pick([10, 15, 20, 30, 40], r), v = int(2, 12, r) * 20, up = r() < 0.5; return one(`${v} ${up ? 'grows' : 'shrinks'} by ${p}%`, 'What is it then?', v * (100 + (up ? p : -p)) / 100, `Find ${p}% of ${v}, then ${up ? 'add it' : 'take it away'}.`); },
    r => { const p = pick([10, 20, 50], r), q = pick([10, 20, 50], r), v = int(1, 8, r) * 100; return one(`${v} grows by ${p}%, then that shrinks by ${q}%`, 'What is it at the end?', v * (100 + p) * (100 - q) / 10000, 'Do one change at a time. The second works on the new number.'); },
  ],
  linear: [
    r => { const x = int(2, 12, r), a = int(2, 9, r), b = int(1, 20, r); return roots(`${a}x + ${b} = ${a * x + b}`, [x], `Take ${b} from both sides, then divide by ${a}.`); },
    r => { const x = int(-9, 12, r) || 4, a = int(5, 9, r), c = int(2, 4, r), b = int(1, 20, r), d = (a - c) * x + b; return roots(`${a}x + ${b} = ${c}x ${sgn(d)}`, [x], 'Gather every x on one side and the plain numbers on the other.'); },
    r => { const x = int(-9, 12, r) || 5, a = int(4, 8, r), b = int(1, 9, r), c = int(2, 3, r), d = int(1, 9, r), e = a * (x + b) - c * (x - d); return roots(`${a}(x + ${b}) = ${c}(x − ${d}) ${sgn(e)}`, [x], 'Multiply out both brackets first.'); },
    r => { const x = int(-6, 9, r) || 3, y = int(-6, 9, r) || -2, a = int(2, 5, r), b = int(2, 5, r), c = int(1, 4, r); return { eq: `${a}x + ${b}y = ${a * x + b * y}\nx − ${c === 1 ? '' : c}y = ${x - c * y}`, ask: 'What are x and y? Give x first, then y, with a comma.', answers: [x, y], ordered: true, hint: `The second line gives x in terms of y. Put that into the first.` }; },
  ],
  quadratic: [
    r => { const x = int(3, 12, r); return roots(`x² = ${x * x}`, [-x, x], 'Two numbers give this when squared.'); },
    r => { const s = distinct(2, -9, 9, r); return roots(`${poly(times(s))} = 0`, s, 'Find two numbers that multiply to the last term and add to the middle one, then flip their signs.'); },
    r => { const s = distinct(2, -9, 9, r), a = int(2, 5, r); return roots(`${poly(times(s).map(k => k * a))} = 0`, s, `Divide everything by ${a} first.`); },
    r => { const p = pick([1, 3, 5, 7, -1, -3, -5], r), q = int(-8, 8, r) || 3; return roots(`${poly([2, -(2 * q + p), p * q])} = 0`, [p / 2, q].sort((a, b) => a - b), 'One answer may be a half. The quadratic formula always works.'); },
  ],
  cubic: [
    r => { const x = int(2, 5, r), k = int(1, 30, r); return roots(`x³ + ${k} = ${x ** 3 + k}`, [x], `Take ${k} from both sides, then find the cube root.`); },
    r => { const s = distinct(2, -6, 6, r).concat(0).sort((a, b) => a - b); return roots(`${poly(times(s))} = 0`, s, 'Every term has an x, so one answer is 0. Factor the rest.'); },
    r => { const s = distinct(3, -5, 5, r); return roots(`${poly(times(s))} = 0`, s, 'Try small numbers that divide the last term. Once one works, divide it out.'); },
    r => { const s = distinct(3, -6, 6, r), a = int(2, 3, r); return roots(`${poly(times(s).map(k => k * a))} = 0`, s, `Divide by ${a}, then try numbers that divide the last term.`); },
  ],
  angles: [
    r => { const a = int(5, 30, r) * 5; return one(`Two straight lines cross. One angle is ${a}°.`, 'How many degrees is the angle beside it?', 180 - a, 'Angles along a straight line add to 180°.'); },
    r => { const a = int(7, 16, r) * 5, b = int(5, 14, r) * 5; return one(`A triangle has angles of ${a}° and ${b}°.`, 'How many degrees is the third?', 180 - a - b, 'The three angles of a triangle add to 180°.'); },
    r => { const x = int(10, 25, r), a = int(2, 4, r), b = int(5, 30, r), m = int(1, 3, r), c = 180 - (a * x + b) - m * x; return one(`Angles on a straight line: (${a}x + ${b})° and (${m === 1 ? '' : m}x ${sgn(c)})°`, 'What is x?', x, 'Add the two expressions and set them equal to 180.'); },
    r => { const n = pick([5, 6, 8, 9, 10, 12], r); return one(`A regular polygon has ${n} equal sides.`, 'How many degrees is each inside angle?', (n - 2) * 180 / n, 'The inside angles add to (n − 2) × 180°.'); },
  ],
  triangles: [
    r => { const a = int(4, 12, r), b = int(4, 12, r), c = int(Math.abs(a - b) + 1, a + b - 1, r); return one(`A triangle is ${a + b + c} long all the way around. Two sides are ${a} and ${b}.`, 'How long is the third side?', c, 'Take the two sides away from the whole way around.'); },
    r => { const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17]], r); return one(`A right triangle has legs of ${a} and ${b}.`, 'How long is the longest side?', c, 'a² + b² = c²'); },
    r => { const [a, b, c] = pick([[7, 24, 25], [9, 40, 41], [10, 24, 26], [20, 21, 29], [12, 35, 37], [15, 20, 25]], r); return one(`A right triangle has a longest side of ${c} and one leg of ${a}.`, 'How long is the other leg?', b, 'c² − a² = b²'); },
    r => { const [a, b, c, d] = pick([[2, 3, 6, 7], [4, 4, 7, 9], [2, 6, 9, 11], [6, 6, 7, 11], [3, 4, 12, 13], [2, 10, 11, 15]], r); return one(`A box is ${a} by ${b} by ${c}.`, 'How far is it from one corner to the opposite corner, through the middle?', d, 'Use a² + b² = c² twice: once across the floor, then up.'); },
  ],
  trig: [
    r => { const h = int(3, 12, r) * 2; return one(`A right triangle has a longest side of ${h} and an angle of 30°. sin 30° = 0.5`, 'How long is the side across from the 30° angle?', h / 2, 'sin = across ÷ longest'); },
    r => { const s = int(4, 12, r); return one(`The side across from a 30° angle in a right triangle is ${s}. sin 30° = 0.5`, 'How long is the longest side?', s * 2, 'sin = across ÷ longest'); },
    r => { const [a, A, T] = pick([[int(5, 30, r), 45, 'tan 45° = 1'], [int(3, 12, r) * 2, 60, 'cos 60° = 0.5']], r); return A === 45 ? one(`You stand ${a} steps from a tower and look up at 45° to its top. ${T}`, 'How many steps high is it above your eyes?', a, 'tan = height ÷ distance') : one(`A rope ${a} long makes a 60° angle with the ground. ${T}`, 'How far along the ground does it reach?', a / 2, 'cos = along ÷ rope'); },
    r => { const [a, b, c] = pick([[3, 8, 7], [5, 8, 7], [7, 15, 13], [8, 15, 13], [5, 21, 19], [16, 21, 19]], r); return one(`Two sides of a triangle are ${a} and ${b}, with 60° between them. cos 60° = 0.5`, 'How long is the third side?', c, 'c² = a² + b² − 2ab cos 60°'); },
  ],
  calculus: [
    r => { const a = int(2, 6, r), n = int(2, 3, r), k = int(1, 4, r); return one(`f(x) = ${a}${SUP[n]}`, `What is the derivative at x = ${k}?`, a * n * k ** (n - 1), 'Bring the power down in front, then lower it by one.'); },
    r => { const a = int(1, 4, r), b = int(-6, 6, r) || 2, c = int(-9, 9, r) || 5, k = int(1, 5, r); return one(`f(x) = ${poly([a, b, c, int(1, 9, r)])}`, `What is the derivative at x = ${k}?`, 3 * a * k * k + 2 * b * k + c, 'Take the derivative term by term, then put the number in.'); },
    r => { const s = distinct(2, -5, 5, r), [p, q] = s, k = (p + q) % 2 ? 2 : 1; return roots(`f(x) = ${poly([2 * k, -3 * (p + q) * k, 6 * p * q * k, int(1, 9, r)])}\nWhere is the derivative zero?`, s, 'Differentiate, divide by the number in front, then solve the quadratic.'); },
    r => { const a = int(1, 4, r), b = int(1, 8, r), k = int(2, 4, r); return one(`∫ from 0 to ${k} of (${3 * a}x² + ${2 * b}x) dx`, 'What is the area?', a * k ** 3 + b * k * k, 'Raise each power by one and divide by the new power, then put in the top limit.'); },
  ],
};

/* One problem: { facts, eq, say, ask, unit, answer | answers, hint, found }. */
export function problem(topics, tier, about = [], rand = Math.random) {
  const topic = pick(topicsOf(topics), rand), t = Math.max(1, Math.min(4, Math.round(tier) || 1)), q = MAKE[topic][t - 1](rand);
  const said = q.answers ? q.answers.join(', ') : String(q.answer);
  return { exact: true, topic, tier: t, key: `${topic}${t}`, tag: `${topic}|${said}`, unit: '', say: 'Solve it true, and it happens just as you meant.', facts: about, found: `The answer was ${said}`, ...q };
}
export const spellFacts = joules => [`This spell needs ${num(Math.round(joules * 100) / 100)} joules`];

const value = t => { const m = /^(-?\d*\.?\d+)(?:\/(\d*\.?\d+))?$/.exec(t); return m ? Number(m[1]) / Number(m[2] || 1) : NaN; };
/* What was typed, as numbers: "x = -2, 3" or "1/2 and 4". */
export function numbers(text) {
  return String(text ?? '').replace(/−/g, '-').replace(/[xy]\s*=|°|%/gi, ' ').replace(/(\d),(?=\d{3}(?!\d))/g, '$1').split(/[,;\s]+|\band\b|\bor\b/i).filter(Boolean).map(value);
}
export function judge(step, typed) {
  const want = step.answers || [step.answer], near = (a, b) => Math.abs(a - b) <= 0.01;
  // A single big answer may be typed with its commas.
  const got = step.answers ? numbers(String(typed ?? '')) : [value(String(typed ?? '').replace(/−/g, '-').replace(/[,\s°%]|x=/gi, ''))];
  if (got.length !== want.length || got.some(n => !Number.isFinite(n))) return false;
  const a = step.ordered ? got : got.slice().sort((x, y) => x - y), b = step.ordered ? want : want.slice().sort((x, y) => x - y);
  return a.every((v, i) => near(v, b[i]));
}

/* ── Paying for it ──────────────────────────────────────────── */
export const HEART_SPARE = 24;     // what a heart gives without harm
const tidy = n => Math.round(n * 100) / 100;
/* The gems give, or take, what they can. Returns how much of the spell that buys, 0 to 1. Nothing bursts, nobody is hurt. */
export function draw(w, s) {
  const need = Number(s.energy) || 0, r = route(w, { ...s, energy: 0 }), notes = [];
  if (need <= 0 || r.through) return { part: 1, notes };
  const gems = w.gems || [], mine = r.shares.length ? r.shares.map(x => x.gem) : [], named = String((r.flow === 'take' ? s.to : s.from) || '').toLowerCase();
  const order = gems.slice().sort((a, b) => named.includes(b.name.toLowerCase().replace(/^(a|an|the) /, '')) - named.includes(a.name.toLowerCase().replace(/^(a|an|the) /, '')) || mine.includes(b) - mine.includes(a) || a.cap - b.cap);
  if (!gems.length) { const got = Math.min(need, HEART_SPARE); w.strain = tidy((w.strain || 0) + got); return { part: got / need, notes: [`${tidy(got)} joules came from the hero's own heart.`] }; }
  const can = g => r.flow === 'take' ? gemRoom(g) : g.held;
  // One stone alone if one will do, the named one first.
  const solo = order.find(g => named && named.includes(g.name.toLowerCase().replace(/^(a|an|the) /, '')) && can(g) >= need) || order.find(g => can(g) >= need);
  let left = need;
  for (const g of solo ? [solo] : order) {
    const n = tidy(Math.min(left, can(g))); if (n <= 0) continue; left = tidy(left - n);
    if (!s.soft) g.held = tidy(g.held + (r.flow === 'take' ? n : -n));
    notes.push(s.soft ? `${n} joules came out of ${g.name} and went back into it. It still holds ${g.held}.` : `${n} joules ${r.flow === 'take' ? 'went into' : 'came out of'} ${g.name}. It now holds ${g.held} of ${g.cap}.`);
    if (left <= 0) break;
  }
  return { part: Math.max(0, Math.min(1, (need - left) / need)), notes };
}
export const stored = w => heldIn(w.gems || []);

/* ── A spell that goes wrong ────────────────────────────────── */
const MISHAPS = [
  'a little fire catches in something near the hero, who has to stamp it out before it spreads',
  'something close by cracks apart, a table, a crate, a pot or a fence rail, and has to be patched or propped',
  'every loose thing nearby leaps up and scatters, and has to be gathered back',
  'a fat puff of soot bursts out and blackens every face',
  'a sheet of cold water drops out of the air onto the hero and whoever stands closest',
  'the ground underfoot turns to slick mud and someone sits down in it',
];
export const mishap = (rand = Math.random) => pick(MISHAPS, rand);

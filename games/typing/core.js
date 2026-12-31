/* ============================================================
   Quill and Blade: the rules. Pure functions, no page needed.

   - measure()   how fast and how clean one line was
   - learn()     what this kid can do, updated line by line
   - goalWpm()   what the story expects of them: a little more than
                 they can do now, and more as the months go by
   - judge()     turns a line into sword work: 0 is a flop, 1 is great
   - weight()    a longer line for this kid is a heavier blow
============================================================ */

import { DEFEND, SETS, SPECIAL } from './lines.js';

export const CHAPTER_SECONDS = 600;           // a chapter with full-length fights and chases
export const FILL_SHARE = 0.5;                // fights and chases take this much of the time that would be left for them
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

export const newSkill = () => ({ wpm: 0, acc: 0.95, lines: 0, base: 0, baseChapter: 0, best: 0, keys: {} });

export function measure({ chars, ms, misses }) {
  const wpm = chars < 2 || ms <= 0 ? 0 : ((chars - 1) / 5) / (ms / 60000);
  return { wpm: Math.min(wpm, 220), acc: chars / (chars + misses), chars, misses };
}

/* The first five lines are averaged to find a starting point. After
   that, recent lines count most, and one odd line cannot swing it. */
export function learn(skill, m, chapter = 0, keys = {}) {
  const s = { ...skill, keys: { ...skill.keys } };
  if (m.chars >= 8 && m.wpm > 0) {
    s.lines++;
    const w = s.lines <= 5 ? 1 / s.lines : 0.09;
    const wpm = s.lines <= 5 ? m.wpm : clamp(m.wpm, s.wpm * 0.6, s.wpm * 1.5);
    s.wpm += (wpm - s.wpm) * w;
    s.acc += (m.acc - s.acc) * (s.lines <= 5 ? 0.3 : 0.09);
    if (s.lines === 5) { s.base = s.wpm; s.baseChapter = chapter; }
    if (m.acc >= 0.95 && m.chars >= 20) s.best = Math.max(s.best, m.wpm);
  }
  for (const [k, v] of Object.entries(keys)) {       // v = { hit, miss, ms }
    const o = s.keys[k] || { n: 0, miss: 0, ms: 0 };
    const n = o.n * 0.97 + v.hit, miss = o.miss * 0.97 + v.miss;
    s.keys[k] = { n: +n.toFixed(2), miss: +miss.toFixed(2), ms: Math.round(o.ms ? o.ms * 0.9 + (v.ms / Math.max(1, v.hit)) * 0.1 : v.ms / Math.max(1, v.hit)) };
  }
  return s;
}

/* Expect improvement: the bar climbs a little every chapter from where
   the kid started, but it never gets more than 12% ahead of them. */
export function goalWpm(skill, chapter) {
  if (skill.lines < 5) return 10;
  const climb = skill.base * (1 + 0.006 * Math.max(0, chapter - skill.baseChapter));
  return Math.max(6, skill.wpm * 1.02, Math.min(climb, skill.wpm * 1.12));
}

// 1: lowercase, no punctuation. 2: capitals and simple marks. 3: everything.
export function stageOf(skill, chapter) {
  const bySpeed = skill.wpm < 14 ? 1 : skill.wpm < 25 ? 2 : 3;
  const byStory = chapter >= 61 ? 3 : chapter >= 25 ? 2 : 1;
  return Math.max(bySpeed, byStory);
}

const ACC = [[0, 0], [0.75, 0], [0.8, 0.2], [0.85, 0.42], [0.9, 0.66], [0.94, 0.85], [0.97, 0.97], [1, 1.06]];
export function accuracyFactor(acc) {
  for (let i = 1; i < ACC.length; i++) if (acc <= ACC[i][0]) {
    const [x0, y0] = ACC[i - 1], [x1, y1] = ACC[i];
    return x1 === x0 ? y1 : y0 + (y1 - y0) * (acc - x0) / (x1 - x0);
  }
  return 1.06;
}
export const judge = (m, goal) => clamp(m.wpm / goal, 0, 1.2) * accuracyFactor(m.acc);

export function dodge(q, dmg) {
  if (q >= 0.9) return { hurt: 0, word: 'Safe!' };
  if (q >= 0.68) return { hurt: Math.min(1, dmg), word: 'Grazed' };
  if (q >= 0.42) return { hurt: Math.max(1, Math.ceil(dmg / 2)), word: 'Hit' };
  return { hurt: dmg, word: 'Direct hit' };
}
export function strike(q, power, perfect) {
  if (q < 0.3) return { harm: 0, word: 'Missed', crit: false };
  const crit = perfect && q >= 1;
  return { harm: Math.max(1, Math.round(power * q * (crit ? 1.5 : 1))), crit, word: crit ? 'Critical hit!' : q >= 0.95 ? 'Great strike!' : q >= 0.7 ? 'Solid hit' : 'Weak hit' };
}

// ── Fitting text to the kid ──────────────────────────────────────
export function tidy(text, stage) {
  let t = text.replace(/\s+/g, ' ').trim();
  if (stage <= 2) t = t.replace(/["()]/g, '').replace(/[;:]/g, ',').replace(/(\w)-(\w)/g, '$1 $2');
  if (stage === 1) t = t.toLowerCase().replace(/[.,!?]/g, '');
  return t.replace(/\s+/g, ' ').trim();
}
export const maxChars = (goal, seconds) => clamp(Math.round(goal * 5 / 60 * seconds), 24, 150);

/* Everyone types the whole line, whatever their speed. The clock, the
   strength of a hit and the number of foes make up the difference. The "|"
   marks in the story files only show where a line can breathe. */
export const whole = (text, stage) => tidy(text.replace(/\s*\|\s*/g, ' '), stage);

/* A long line takes a slow typist longer, so it lands a heavier blow. A
   16-second line counts as 1. This way a slow typist meets one or two foes
   in the time that a fast one meets five. */
export const weight = (chars, goal) => clamp(chars / (goal * 5 / 60) / 16, 0.7, 2.2);
export const usualLine = goal => clamp(maxChars(goal, 18) * 0.85, 42, 88);     // characters in a made-up fight line
export const lineSeconds = goal => usualLine(goal) / (goal * 5 / 60) + 3.2;

export function fillNames(text, hero) {
  const g = hero.kind === 'girl'
    ? { e: 'she', m: 'her', s: 'her', f: 'herself' } : { e: 'he', m: 'him', s: 'his', f: 'himself' };
  return text.replace(/@/g, hero.name).replace(/\{([emsfEMSF])\}/g, (_, k) => {
    const w = g[k.toLowerCase()];
    return k === k.toLowerCase() ? w : w[0].toUpperCase() + w.slice(1);
  });
}

// ── Warmup made from this kid's weakest keys ─────────────────────
export function weakKeys(skill, n = 4) {
  const all = Object.entries(skill.keys).filter(([k, v]) => /^[a-z]$/.test(k) && v.n >= 6);
  if (all.length < 8) return [];
  const avg = all.reduce((s, [, v]) => s + v.ms, 0) / all.length || 1;
  return all.map(([k, v]) => [k, v.miss / (v.n + v.miss) * 4 + Math.max(0, v.ms / avg - 1)])
    .sort((a, b) => b[1] - a[1]).slice(0, n).map(x => x[0]);
}
export function drill(words, weak, limit, rnd = Math.random) {
  const score = w => weak.reduce((s, k) => s + (w.split(k).length - 1), 0);
  const pool = weak.length ? words.filter(w => score(w) > 0) : words.filter(w => w.length <= 5);
  const out = []; let len = 0, tries = 0;
  while (tries++ < 200) {
    const w = pool[Math.floor(rnd() * pool.length)];
    if (out.includes(w)) continue;
    if (len + w.length + 1 > limit) { if (out.length >= 3) break; if (len > limit) break; }
    out.push(w); len += w.length + 1;
  }
  return out.join(' ');
}

// ── Foes. dmg is what the player sees; hp is cut by foeHp. ───────────────────
export const foeHp = f => Math.round(f.hp * (FILL_SHARE + 0.1));               // what a foe starts with
export const powerOf = (chapter, blade = 0) => 10 + Math.floor((chapter - 1) / 12) * 2 + blade;
export const FOES = {
  biscuit: { name: 'Biscuit', e: '🐐', hp: 20, dmg: 1, how: 'beast' }, // only ever chases
  inkling: { name: 'Inkling', e: '🫧', hp: 18, dmg: 2, how: 'blot' }, wolf: { name: 'Grey Wolf', e: '🐺', hp: 26, dmg: 3, how: 'beast' },
  thief: { name: 'Road Thief', e: '🥷', hp: 28, dmg: 3, how: 'blade' }, mosstooth: { name: 'Old Mosstooth', e: '🧌', hp: 72, dmg: 4, how: 'giant' },
  rat: { name: 'River Rat', e: '🐀', hp: 24, dmg: 3, how: 'beast' }, bandit: { name: 'Bridge Bandit', e: '🏹', hp: 32, dmg: 3, how: 'archer' },
  lurker: { name: 'Marsh Lurker', e: '🐊', hp: 38, dmg: 4, how: 'beast' }, croak: { name: 'Baron Croak', e: '🐸', hp: 88, dmg: 4, how: 'huge' },
  bat: { name: 'Cave Bat', e: '🦇', hp: 28, dmg: 3, how: 'flyer' }, golem: { name: 'Stone Golem', e: '🗿', hp: 46, dmg: 5, how: 'giant' },
  spider: { name: 'Crystal Spider', e: '🕷️', hp: 38, dmg: 4, how: 'beast' }, warden: { name: 'The Iron Warden', e: '🤖', hp: 104, dmg: 5, how: 'giant' },
  mask: { name: 'Masked Thief', e: '🎭', hp: 40, dmg: 4, how: 'blade' }, duelist: { name: 'Academy Duelist', e: '🤺', hp: 46, dmg: 4, how: 'blade' },
  clockguard: { name: 'Clock Guard', e: '⚙️', hp: 50, dmg: 5, how: 'blade' }, silvermask: { name: 'The Silver Mask', e: '👺', hp: 116, dmg: 5, how: 'blade' },
  pirate: { name: 'Pirate', e: '🏴‍☠️', hp: 48, dmg: 4, how: 'blade' }, crab: { name: 'Giant Crab', e: '🦀', hp: 54, dmg: 5, how: 'beast' },
  serpent: { name: 'Sea Serpent', e: '🐍', hp: 56, dmg: 5, how: 'beast' }, kraken: { name: 'The Kraken', e: '🐙', hp: 130, dmg: 6, how: 'huge' },
  scorpion: { name: 'Glass Scorpion', e: '🦂', hp: 54, dmg: 5, how: 'beast' }, raider: { name: 'Sand Raider', e: '🐪', hp: 58, dmg: 5, how: 'archer' },
  mirage: { name: 'Mirage Knight', e: '🛡️', hp: 62, dmg: 5, how: 'blade' }, wyrm: { name: 'The Sand Wyrm', e: '🪱', hp: 142, dmg: 6, how: 'huge' },
  snowwolf: { name: 'Snow Wolf', e: '🐺', hp: 60, dmg: 5, how: 'beast' }, wraith: { name: 'Ice Wraith', e: '👻', hp: 64, dmg: 6, how: 'blot' },
  giant: { name: 'Frost Giant', e: '🧊', hp: 76, dmg: 7, how: 'giant' }, vorrn: { name: 'Vorrn the White', e: '🐉', hp: 154, dmg: 7, how: 'huge' },
  papersoldier: { name: 'Paper Soldier', e: '📜', hp: 66, dmg: 6, how: 'blade' }, blot: { name: 'Great Blot', e: '🌑', hp: 70, dmg: 6, how: 'blot' },
  forgotten: { name: 'Forgotten Knight', e: '⚔️', hp: 74, dmg: 6, how: 'blade' }, shadow: { name: 'Your Own Shadow', e: '👤', hp: 164, dmg: 7, how: 'blade' },
  inkknight: { name: 'Ink Knight', e: '♞', hp: 76, dmg: 7, how: 'blade' }, hound: { name: 'Hush Hound', e: '🐕‍🦺', hp: 72, dmg: 6, how: 'beast' },
  page: { name: 'Storm of Pages', e: '🌪️', hp: 74, dmg: 6, how: 'flyer' }, hush: { name: 'The Hush', e: '🌫️', hp: 190, dmg: 7, how: 'blot' },
};

// ── More lines, for when a scene has used up its own ─────────────
// Chapters where Pip or Bram is somewhere else.
export const ALONE = new Set([54, 55, 56, 81, 95, 96]);
export const NO_BRAM = new Set([...ALONE, 39, 41, 44, 78, 98, 99]);

/* kind: 'atk', 'def', 'run' or 'pursue'. Lines not used lately come first,
   and lines near `target` characters, so slower typists get shorter ones. */
export function extraLine(kind, foe, { name, seen = [], chapter = 99, target = 60, rnd = Math.random } = {}) {
  const pip = chapter >= 3 && !ALONE.has(chapter), bram = chapter >= 5 && !NO_BRAM.has(chapter);
  const sets = kind === 'atk' ? [[...(SPECIAL[foe] || []), ...SETS.strike, ...(pip ? SETS.pip : []), ...(bram ? SETS.bram : [])]]
    : kind === 'def' ? [DEFEND[foe] || [], SETS.defend] : [SETS[kind]];
  const unused = list => list.filter(t => !seen.includes(t));
  let fresh = sets.map(unused).find(l => l.length);
  if (!fresh) { // everything has had a turn, so start again with the oldest
    const all = sets.flat(); fresh = seen.filter(t => all.includes(t)).slice(0, Math.ceil(all.length / 2));
    for (const t of fresh) seen.splice(seen.indexOf(t), 1);
  }
  const near = [...fresh].sort((a, b) => Math.abs(a.length - target) - Math.abs(b.length - target)).slice(0, Math.max(3, Math.ceil(fresh.length / 2)));
  const t = near[Math.floor(rnd() * near.length)];
  seen.push(t);
  const said = t.replaceAll('#', name || theName(foe));
  return said[0].toUpperCase() + said.slice(1);
}
export function theName(foe) {
  const n = FOES[foe]?.name || foe;
  if (/^(Old Mosstooth|Baron Croak|Biscuit|Vorrn)/.test(n)) return n.replace(' the White', '');
  if (foe === 'shadow') return 'the shadow';
  const plain = n.replace(/^The /, '');
  return 'the ' + (/^(Hush|Kraken|Iron Warden|Silver Mask|Sand Wyrm)$/.test(plain) ? plain : plain.toLowerCase());
}

// ── Reading the story files ──────────────────────────────────────
const gift = s => { const t = (s || '').trim(); return t || null; };
const cutGift = s => { const i = s.lastIndexOf(';'); return i < 0 ? [s.trim(), null] : [s.slice(0, i).trim(), gift(s.slice(i + 1))]; };
export function parseStory(text) {
  const chapters = []; let ch = null, last = null, at = null, light = false;
  for (const raw of text.split('\n')) {
    const line = raw.trim(); if (!line || line.startsWith('//')) continue;
    let m;
    if ((m = line.match(/^= (\d+) (.+?) \[(\w+)\]$/))) { if (at || light) throw new Error(`Chapter ${ch.n}: a tag with no scene after it`); ch = { n: +m[1], title: m[2], place: m[3], scenes: [] }; chapters.push(ch); last = null; continue; }
    if (!ch) throw new Error('Text before the first chapter: ' + line);
    const add = s => { if (at) s.at = at; if (light) s.light = true; at = null; light = false; ch.scenes.push(s); last = s; };
    // [light] and [a place] mark the next scene. They are not scenes, because the kids' saved places count scenes.
    if (line === '[light]') light = true;
    else if ((m = line.match(/^\[(\w+)\]$/))) at = m[1];
    else if ((m = line.match(/^> (.+)$/))) add({ t: 'tell', text: m[1] });
    else if ((m = line.match(/^- (.+)$/))) add({ t: 'type', text: m[1] });
    else if ((m = line.match(/^! (.+?) => (.+?) :: (.+)$/))) { const [lose, g] = cutGift(m[3]); add({ t: 'quick', text: m[1], win: m[2], lose, gift: g }); }
    else if ((m = line.match(/^~ (.+)$/))) { if (last?.t === 'log') last.lines.push(m[1]); else add({ t: 'log', lines: [m[1]] }); }
    else if ((m = line.match(/^% (.+)$/))) { if (last?.t === 'sneak') last.lines.push(m[1]); else add({ t: 'sneak', lines: [m[1]] }); }
    else if ((m = line.match(/^# (.+?) => (.+)$/))) add({ t: 'lock', text: m[1], win: m[2] });
    else if ((m = line.match(/^\? (.+)$/))) add({ t: 'choice', text: m[1], options: [] });
    else if ((m = line.match(/^(\d) (.+?) => (.+)$/)) && last?.t === 'choice') { const [out, g] = cutGift(m[3]); last.options.push({ text: m[2], out, gift: g }); }
    else if ((m = line.match(/^(\*\*|\*1|\*) (\w+)(?: "([^"]+)")?: (.+)$/))) add({ t: 'fight', boss: m[1] === '**', solo: m[1] === '*1', foe: m[2], name: m[3], text: m[4], a: [], d: [] });
    else if ((m = line.match(/^\+([ad]) (.+)$/)) && last?.t === 'fight') last[m[1]].push(m[2]);
    else if ((m = line.match(/^(\^>?) (\w+)(?: "([^"]+)")?: (.+)$/))) add({ t: 'chase', pursue: m[1] === '^>', foe: m[2], name: m[3], text: m[4], r: [] });
    else if ((m = line.match(/^\+r (.+)$/)) && last?.t === 'chase') last.r.push(m[1]);
    else if ((m = line.match(/^(\w+)> (.+)$/))) add({ t: 'say', who: m[1], text: m[2] });
    else throw new Error(`Chapter ${ch.n}: cannot read "${line}"`);
  }
  return chapters;
}

/* About how long a scene takes this kid, in seconds, so the fights can
   be sized. Story lines keep their full length, and fights and chases
   share out FILL_SHARE of what is left of CHAPTER_SECONDS. */
export function sceneSeconds(s, goal) {
  const speed = goal * 5 / 60;                                     // characters per second
  const one = t => whole(t, 3).length / speed + 2.5;
  switch (s.t) {
    case 'type': return one(s.text);
    case 'quick': return one(s.text) + 2;
    case 'log': return s.lines.reduce((n, l) => n + one(l) * 1.5, 0);
    case 'sneak': return s.lines.reduce((n, l) => n + one(l), 0);
    case 'lock': return s.text.length / speed * 2 + 3;
    case 'choice': return one(s.options[0]?.text || '') + 5;
    case 'tell': case 'say': return Math.min(7, s.text.length / 25);
    default: return 0;                                             // fights and chases fill what is left
  }
}
export const isFill = s => s.t === 'fight' || s.t === 'chase';
export function fillBudget(chapter, index, goal, spent) {
  const rest = chapter.scenes.slice(index + 1);
  const later = rest.reduce((n, s) => n + sceneSeconds(s, goal), 0);
  const fills = 1 + rest.filter(isFill).length;
  const story = 62 + chapter.scenes.reduce((n, s) => n + sceneSeconds(s, goal), 0);        // 62 is the warmup
  const target = story + Math.max(0, CHAPTER_SECONDS - story) * FILL_SHARE;
  return Math.max(40 * FILL_SHARE, (target - spent - later) / fills);
}

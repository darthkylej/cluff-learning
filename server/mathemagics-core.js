/* ============================================================
   The rules of The Forbidden Art of Mathemagics. Pure functions,
   no database and no AI.

   The AI imagines, this file decides, the database remembers.
   The AI may propose anything. Energy, health, coins, locks, what
   someone feels and whether a spell works are settled here.
============================================================ */

import { nudge as shift } from './mathemagics-scene.js';

export const HEART_LIMIT = 50;        // joules a heart can move and live
const FELT = 25;                      // below this it is not even felt
const REST = 12;                      // joules of strain that fade with each calm turn

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const num = (v, lo, hi, dflt) => { const n = Number(v); return Number.isFinite(n) ? clamp(n, lo, hi) : dflt; };
const int = (v, lo, hi, dflt) => Math.round(num(v, lo, hi, dflt));
export const line = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const list = v => Array.isArray(v) ? v : [];
const bare = s => line(s, 80).toLowerCase().replace(/^(?:(?:a|an|the|his|her|their|my|your|some|that|this|one)\s+)+/, '');
const inside = (x, y) => new RegExp(`(^|\\W)${y.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\W|$)`).test(x);
export const same = (a, b) => { const x = bare(a), y = bare(b); return !!x && !!y && (x === y || inside(x, y) || inside(y, x)); };
// The best match in a list: the same name, then the same kind of thing ("the
// portcullis" is the iron portcullis, not its winch), then any likeness.
const kindOf = s => bare(s).split(/ (?:on|in|at|under|by|of|with|across|behind|to|from|as|fixed|full)\b/)[0].split(' ').at(-1);
export function find(arr, name) { const y = bare(name); if (!y) return null; return arr.find(t => bare(t.name) === y) || arr.find(t => same(t.name, name) && kindOf(t.name) === kindOf(name)) || arr.find(t => same(t.name, name)) || null; }
// Shortened between words, never in the middle of a phrase.
export const clip = (s, n) => { const t = line(s, 400); if (t.length <= n) return t; return t.slice(0, n + 1).replace(/\s+\S*$/, '').replace(/[\s,;:.]+(?:(?:with|and|or|of|the|a|an|to|from|into|by|for|in|on|at|where|that|which|past|toward|towards|under|over)[\s,;:.]*)*$/i, ''); };
export const exactly = (a, b) => !!bare(a) && bare(a) === bare(b);
export const slug = s => line(s, 60).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

/* ── Health ─────────────────────────────────────────────────── */
// Strain is energy the heart has moved and not yet recovered from.
export const strainHurt = strain => strain >= FELT ? strain : 0;
export const healthNow = w => Math.max(0, Math.round(w.health - strainHurt(w.strain)));
export const isDead = w => w.strain > HEART_LIMIT || healthNow(w) <= 0;
export function calm(w) { w.strain = Math.max(0, w.strain - REST); w.health = Math.min(100, w.health + 3); }

/* ── Spells ─────────────────────────────────────────────────── */
// give: the mage must supply the energy. take: the energy comes out and needs a home.
export const FORMS = {
  lift: { flow: 'give', name: 'Lifting',  eq: 'E = m × g × h',     say: 'Weight in kilograms, times 10 for the pull of the earth, times how high.' },
  push: { flow: 'give', name: 'Pushing',  eq: 'E = ½ × m × v²',    say: 'Half the weight, times the speed, times the speed again.' },
  stop: { flow: 'take', name: 'Stopping', eq: 'E = ½ × m × v²',    say: 'Half the weight, times the speed, times the speed again.' },
  heat: { flow: 'give', name: 'Warming',  eq: 'E = m × c × change', say: 'Weight, times how stubborn the stuff is about heat, times how many degrees.' },
  cool: { flow: 'take', name: 'Chilling', eq: 'E = m × c × change', say: 'Weight, times how stubborn the stuff is about heat, times how many degrees.' },
  fall:   { flow: 'take', name: 'Catching',     eq: 'E = m × g × h',       say: 'A falling thing gives back what it took to raise it: weight, times 10, times how high it fell from.' },
  melt:   { flow: 'give', name: 'Melting',      eq: 'E = m × L',           say: 'Grams, times how much each gram drinks to turn liquid.' },
  freeze: { flow: 'take', name: 'Freezing',     eq: 'E = m × L',           say: 'Grams, times how much each gram gives up to turn solid.' },
  light:  { flow: 'give', name: 'Making light', eq: 'E = P × t',           say: 'How bright, in watts, times how many seconds it shines. One watt of pure light is a good lantern.', own: true },
  dark:   { flow: 'take', name: 'Darkening',    eq: 'E = P × t',           say: 'Drink the light as fast as the lamp makes it: its watts, times the seconds you want it dark.' },
  sound:  { flow: 'give', name: 'Making sound', eq: 'E = P × t',           say: 'How loud, in watts, times how many seconds. One watt is a trumpet right at your ear.', own: true },
  hush:   { flow: 'take', name: 'Hushing',      eq: 'E = P × t',           say: 'Swallow the sound as fast as it is made: its watts, times the seconds of silence.' },
  slick:  { flow: 'give', name: 'Smoothing',    eq: 'F = μ × m × g\nE = F × d', say: 'Rubbing is a force: the rubbing number, times the weight, times 10. Pay for it over the whole distance and the thing slides as if on ice.' },
  grip:   { flow: 'give', name: 'Gripping',     eq: 'F = μ × m × g\nE = F × d', say: 'The same force, the other way. What was slipping holds fast.' },
  spring: { flow: 'give', name: 'Bending',      eq: 'E = ½ × k × x²',      say: 'Half the stiffness, times how far it bends, times how far again. Bows, latches and bars all remember their shape.' },
  spark:  { flow: 'give', name: 'Calling a spark', eq: 'E = Q × V',        say: 'How much charge jumps, times how many volts push it. A spark leaps a hand\'s width, no more.', own: true },
  lightning: { flow: 'give', name: 'Calling lightning', eq: 'E = Q × V', say: 'A spark grown huge. Coulombs of charge, pushed by millions of volts, along the whole road from your hand to where you point.', own: true },
  wind:   { flow: 'give', name: 'Raising wind', eq: 'm = 1.2 × V\nE = ½ × m × v²', say: 'Air has weight, 1.2 kilograms for each cubic meter. After that it is a push like any other.', own: true },
  shape:  { flow: 'give', name: 'Shaping',      eq: 'm = density × V\nE = m × g × h', say: 'Measure the piece you mean to move, weigh it, and lift it where you want it. The rest stays as it was.' },
};
// How hard a thing rubs when it slides, and what a gram drinks to melt.
export const RUB = { ice: 0.05, iron: 0.5, metal: 0.5, steel: 0.5, stone: 0.6, wood: 0.4, cloth: 0.5, straw: 0.4, flesh: 0.6, other: 0.5 }, MELT = { ice: 334, water: 334, snow: 334, wax: 200, lead: 23 };
const HEAT = { iron: 450, metal: 450, steel: 450, water: 4200, soup: 4200, ice: 2100, wood: 1700, straw: 1700, stone: 800, air: 1000, cloth: 1300, flesh: 3500, other: 1000 };
const NICE = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 12, 15, 20, 25, 30, 40, 50, 60, 70, 80, 100, 150, 200, 300, 400, 500, 800, 1000, 2000, 5000, 10000];
const nice = v => NICE.reduce((a, b) => Math.abs(Math.log(b / v)) < Math.abs(Math.log(a / v)) ? b : a);
const tidy = n => Math.round(n * 1000) / 1000;

// The laws of mathemagics. The game keeps every one of them from the start, but
// says so only after the player has worked it out or a teacher has explained it.
export const LAWS = {
  exact:  { name: 'Be exact', say: 'It only listens to a true number.' },
  touch:  { name: 'Energy needs a path', say: 'You must touch the thing, or hold something that touches it.' },
  heart:  { name: 'What a heart can bear', say: `Under ${FELT} joules you feel nothing. ${FELT} costs a quarter of your health, ${HEART_LIMIT} costs half. More than ${HEART_LIMIT} stops your heart.` },
  adds:   { name: 'It adds up', say: 'Your heart still carries the last spell until you have rested.' },
  home:   { name: 'Say where it goes', say: 'Energy always goes somewhere. If you do not say where, it chooses, and it chooses badly.' },
  gem:    { name: 'Gems', say: 'A gem carries energy so your heart does not have to. Each holds only so much, and it can give only what is inside it.' },
  wave:   { name: 'A wave can cross a gap', say: 'When nothing joins you to a thing, shape the energy as a sine wave that matches it. Upside down, the wave pulls instead of pushing.' },
  burst:  { name: 'A gem can burst', say: 'Push too much through a gem and it breaks. What was inside leaps to the most fragile thing nearby.' },
  wobble: { name: 'Nearly right', say: 'A number that is almost true works, but badly.' },
};
export function learn(w, id) { if (!LAWS[id] || w.laws.includes(id)) return null; w.laws.push(id); return `You have worked something out: ${LAWS[id].name}`; }

// Can the hero put a hand on it? They may step up to anything that stays still.
const WAVE = /\b(sine|sin|waves?|ripples?|frequency|wavelength|amplitude|hertz|pulse|resonan\w*)\b/i;
export const wantsWave = text => WAVE.test(text);
export const heldBy = (here, name) => { for (const p of here) { const t = find(list(p.holds), name); if (t) return { t, p }; } return null; };
export function reachOf(v, text, w, place, here) {
  if (FORMS[v.form]?.own) return true;             // light, sound, sparks and wind begin in the hero's own hand
  if (find([...w.items, ...w.gems], v.thing)) return true;
  const theirs = heldBy(here, v.thing), person = !theirs && find(here, v.thing);
  if (/\b(touch(ing)?|hold(ing)?|grip(ping)?|grab(bing)?|press(ing)?|lean(ing)?)\b|\b(hands?|palms?|fist|fingers?)\s+(is |are )?(on|against|to|flat|around|over)\b/i.test(text) && !person && !theirs) return true;
  if (theirs) return !awake(theirs.p) || theirs.p.with || v.reach === 'near';
  if (person) return person.with || !['ok', undefined].includes(person.state) || v.reach === 'near';
  const t = find(place.things, v.thing); if (t) return (t.height || 0) <= 2.5 && !(t.speed > 0 && v.reach === 'far');
  if (find(place.exits, v.thing) || list(place.exits).some(x => x.blocked && inTheWay(x, v.thing))) return true;      // what stands in the way can be walked up to
  return v.reach !== 'far';
}
export const kgIn = t => { const m = /([\d.,]+)\s*(?:kg|kilo(?:gram)?s?)\b/i.exec(t || ''); return m ? Number(m[1].replace(',', '')) : null; };

// What is being moved, from the record of it. The steps to solve are made in mathemagics-sums.js.
// Lightning is not a hand's-width spark, whatever the storyteller called it.
export const asLightning = (form, text) => ['spark', 'light', 'heat', 'push'].includes(form) && /\b(?:lightning|thunderbolts?)\b(?![- ](?:fast|quick))/i.test(text || '') ? 'lightning' : form;
export function spellOf(v, place, w, here = []) {
  const form = FORMS[v.form] ? v.form : null; if (!form) return null;
  const thing = find(w?.items || [], v.thing) || find(list(place?.things), v.thing) || heldBy(here, v.thing)?.t, person = !thing && find(here, v.thing), exit = !thing && !person && (find(list(place?.exits), v.thing) || list(place?.exits).find(x => x.blocked && inTheWay(x, v.thing)));
  const s = { form, flow: FORMS[form].flow, id: thing?.id, exit: exit?.id, thing: line(thing?.name || person?.name || (exit && find([exit], v.thing) ? exit.name : '') || v.thing, 60).replace(/^an? /i, 'the ') || 'it', from: line(v.from, 60), to: line(v.to, 60) };
  const real = thing?.mass ?? (person ? 70 : kgIn(exit?.blocked)); s.mass = real > 0 ? Number(Number(real).toPrecision(2)) : nice(num(v.mass, 0.01, 10000, 1));
  // Its weight is news to the hero unless they have weighed it or can see it written on the way out.
  s.unweighed = !!thing && !thing.weighed && !list(place?.exits).some(e => kgIn(e.blocked) === thing.mass);
  if (form === 'fall') { s.real = thing?.height > 0.5; s.height = Math.max(0.5, Math.round(num(s.real ? thing.height : v.height, 0.5, 100, 2) * 2) / 2); s.energy = s.mass * 10 * s.height; }
  if (form === 'melt' || form === 'freeze') { const m = `${s.thing} ${v.stuff}`.toLowerCase(); s.stuff = Object.keys(MELT).find(k => m.includes(k)) || 'water'; s.L = MELT[s.stuff]; }
  if (form === 'slick' || form === 'grip') { const m = `${s.thing} ${v.stuff}`.toLowerCase(); s.mu = RUB[Object.keys(RUB).find(k => m.includes(k)) || 'other']; }
  if (FORMS[form].own) { s.own = true; s.unweighed = false; s.id = undefined; }
  if (form === 'lift') { s.height = Math.max(0.5, Math.round(num(v.height, 0.1, 100, 1) * 2) / 2); s.energy = s.mass * 10 * s.height; }
  if (form === 'push' || form === 'stop') { s.real = form === 'stop' && thing?.speed > 0; s.speed = int(form === 'stop' ? thing?.speed || v.speed : v.speed, 1, 100, 4); s.energy = 0.5 * s.mass * s.speed ** 2; }
  if (form === 'heat' || form === 'cool') { s.stuff = HEAT[v.stuff] ? v.stuff : 'other'; s.c = HEAT[s.stuff]; s.change = Math.max(1, int(v.change, 1, 500, 10)); s.energy = s.mass * s.c * s.change; }
  s.stuff ||= line(v.stuff, 20); s.energy = tidy(s.energy || 0);
  return s;
}

/* Did the words ask for mathemagics at all? Giving orders or bluffing is not a spell,
   and a spell is never cast on something the words do not point to. */
const CRAFT = /\b(?:\w*(?:magic|magik|magick)(?:al|ally|s)?|spell|joules?|energy|sine|waves?|gems?)\b|\d/i;
const ORDERS = /^\s*(?:i\s+)?(?:(?:quietly|loudly|then)\s+)?(?:shout|command|order|tell|ask|say|yell|bluff|claim|whisper|call (?:out|to))\b/i;
const DOES = {
  lift: /lift|rais|float|weigh|hoist|levitat/i, fall: /catch|soften|slow|cushion|fall/i, push: /push|throw|hurl|shov|slid|knock|fling|send|mov|launch|toss|shoot|roll|drive|force/i, stop: /stop|halt|still|freeze/i,
  heat: /heat|warm|burn|boil|ignite|light|fire|flame|kindl|alight|ablaze|scorch|sear/i, cool: /cool|chill|cold|douse|snuff|put .{0,30}out|quench/i, melt: /melt|thaw/i, freeze: /freez|frost|ice/i,
  light: /light|glow|flash|shine|glare|bright|blind/i, dark: /dark|dim|snuff|put .{0,30}out|drink/i, sound: /sound|voice|shout|noise|bang|hum|speak|call|yell|echo/i, hush: /hush|silen|quiet|muffle/i,
  slick: /slick|slip|grease|friction/i, grip: /grip|stick|hold|friction/i, spring: /bend|spring|latch|bow|flex|snap/i, spark: /spark|lightning|shock|jolt|zap/i, lightning: /lightning|thunderbolt/i,
  wind: /wind|gust|blow|air|breeze/i, shape: /carv|shap|cut|split|break|crack|hollow|dig/i,
};
export function asksMagic(text, form, thing) {
  const t = String(text || '');
  if (CRAFT.test(t) || /\b(?:again|once more|same thing)\b/i.test(t)) return true;
  if (ORDERS.test(t)) return form === 'sound' && /voice|sound/i.test(t);
  return !!DOES[form]?.test(t) || String(thing || '').toLowerCase().split(/[^a-z]+/).some(w => w.length > 2 && !['the', 'and', 'with'].includes(w) && new RegExp(`\\b${w}`, 'i').test(t));
}

// Heat or cold put into a living body does what it truly does, whoever it is.
export function onBody(s, people) {
  const named = n => String(n || '').toLowerCase().replace(/^(?:the|a|an) /, ''), p = list(people).find(q => named(q.name) === named(s?.thing));
  if (!p || !/^(heat|cool)$/.test(s.form) || !(s.change >= 30)) return '';
  const hot = s.form === 'heat';
  return s.change >= 60 ? `This is a living body, and ${s.change} degrees of ${hot ? 'heat' : 'cold'} is far more than any body survives. ${p.name} dies of it here and now, whoever they are and whatever was planned for them. Tell it in one short sentence, as quick as a candle going out: a flash and they are gone. Say nothing of the body, remains or any smell. Then show how others take it.`
    : `This is a living body: ${p.name} is badly ${hot ? 'burned' : 'frozen'}, falls, and cannot fight or walk away. No gore.`;
}

// "Incinerate it", "turn it to dust": enough heat to leave nothing, however small the storyteller made it.
const ASH = /\b(?:incinerat\w*|disintegrat\w*|vapou?ri[sz]\w*|obliterat\w*)\b|\b(?:to|into)\s+(?:a\s+pile\s+of\s+)?(?:ash(?:es)?|dust|cinders)\b|\bburn\w*\b[^.!?]{0,40}?\b(?:to nothing|away completely|to a crisp)\b/i;
export function asAsh(v, text) { if (ASH.test(String(text || ''))) { v.form = 'heat'; v.ash = true; } return v; }
export function ashSpell(s, v, text) {
  if (!s || !v.ash) return s;
  s.change = 1200; s.energy = tidy(s.mass * s.c * s.change);
  s.vast = `This destroys ${s.thing} completely: it is ash and dust in a moment, whoever holds or guards it, and nothing of it can be saved or read. Everything else the hero named to be destroyed in these words goes the same way: "${line(text, 200)}". Nothing else is harmed. Say so plainly, describe nothing of any body, and show how others take it.`;
  return s;
}

export const gemRoom = g => g.cap - g.held;
const fragile = place => list(place?.things).slice().sort((a, b) => (b.fragile || 0) - (a.fragile || 0))[0]?.name || 'the nearest breakable thing';

/* Which of the hero's own gems the words mean: "the red gem", "my gems", "the green gem
   and the red one". Empty when they mean something else, such as a fire or a river. */
const ANY_GEM = /^(?:(?:all|both|every|each|two|three|four|five|six|the|my|of|own|energy|stored|power|heat|in|inside|from|out|bit|scrap|drop|and)\s+)*(?:gems?|gemstones?|jewels?|stones)(?:\s+(?:i|you|we|they)\s+\w+|\s+in (?:my|his|her|their|the) (?:pocket|hand|pouch|pack)s?)?$/;
export function gemsMeant(w, words) {
  let t = line(words, 120).toLowerCase(); const hit = [];
  for (const g of list(w.gems).slice().sort((a, b) => bare(b.name).length - bare(a.name).length)) { const n = bare(g.name); if (n && inside(t, n)) { hit.push(g); t = t.replace(n, ' '); } }
  return hit.length ? w.gems.filter(g => hit.includes(g)) : ANY_GEM.test(t.trim()) ? w.gems.slice() : [];
}
// A gem the hero named in their own words is the one they meant, whatever the storyteller reported.
export function saidGem(w, s, text) {
  const t = String(text || '').toLowerCase(), hit = list(w.gems).filter(g => g.id !== s.id && bare(g.name) && inside(t, bare(g.name))), k = s.flow === 'take' ? 'to' : 'from';
  if (hit.length && /gem|stone|jewel|^(?:me|my|self|myself|heart|my heart|none|unknown|unsaid)?$/i.test(s[k] || '')) s[k] = hit.map(g => g.name).join(' and ');
  return s;
}
// What is called a gem is one: the hero can draw on it.
export const isGemName = name => /\b(gem|gemstone|ruby|emerald|sapphire|diamond|opal|garnet|amethyst|topaz)\s*$/i.test(name || '');
// All the energy, and not merely "all of us" or "all the lamps".
export const wantsAll = text => /\b(?:all|everything|every (?:bit|scrap|drop|last)|entire|whole)\b[^.!?,]{0,30}?\b(?:energy|joules?|power|stored|stores?|it holds|it has|in it|inside|heat)\b|\b(?:energy|joules?|power)\b[^.!?,]{0,20}?\ball\b|\b(?:use|release|unleash|pour|spend|dump|give|draw|empty)\w*\b[^.!?,]{0,20}?\b(?:everything|all of it|it all|the lot)\b|\bempty\w*\b[^.!?,]{0,30}?\b(?:gems?|stones?)\b|\b(?:all|everything) (?:of )?(?:my|the|its) (?:\w+ )?gems?\b/i.test(text || '');

// Thrown is a push, however the storyteller counted it.
export function asFlight(v, text) {
  const t = String(text || '');
  if (['lift', 'push'].includes(v.form) && /\b(?:catapult|launch|fling|hurl)\w*/i.test(t)) { v.form = 'push'; if (/\b(?:incredibl\w+|great|tremendous|huge|enormous|fast|speed)\b/i.test(t)) v.speed = Math.max(Number(v.speed) || 0, 30); }
  if (['lift', 'push'].includes(v.form) && FLY.test(t)) { v.form = 'push'; v.reach = 'near'; v.speed = Math.max(Number(v.speed) || 0, 30); }
  return v;
}
const FLY = /\b(?:fly|flies|flying)\b/i;
// Moving the whole company moves all their weight. Landing them softly takes the motion back into the gem.
const COMPANY = /\b(?:all of (?:you|us)|us all|we all|everyone|everybody|ourselves|the (?:whole )?(?:group|party|company)|(?:two|three|four|five|six) of us)\b/i, HOWMANY = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
export function asCompany(s, w, text, here = []) {
  const t = String(text || ''); if (!s || !['push', 'lift'].includes(s.form)) return s;
  // "Fly Pell, Ivo, Wick and myself": all of them go, and land softly.
  const flying = FLY.test(t), named = flying ? [...new Set(list(here))].filter(p => new RegExp(`\\b${firstName(p.name).replace(/[^\p{L}'-]/gu, '')}\\b`, 'iu').test(t)) : [];
  if (flying && named.length && (named.length > 1 || /\b(?:my ?self|yourself|himself|herself|me|us)\b/i.test(t))) {
    for (const p of here) p.with = named.includes(p);
    s.mass = 50 + 70 * named.length; s.thing = `you, ${named.map(p => p.name).join(', ')}`; s.id = undefined; s.unweighed = false; s.group = true; s.energy = tidy(0.5 * s.mass * s.speed ** 2);
    s.to = line(t, 200); s.soft = 'At the end the hero draws the motion back into the gem, so everyone lands softly and unhurt.';
    s.vast = `All of them rise together, ${s.thing}, and nobody is left hanging. They fly the whole way and come down where the hero meant to go: "${line(t, 200)}". They have left this place. Tell the flight and then the landing, and where they stand now. Companions are thrilled or nervous as suits them, and trust the hero.`;
    return s;
  }
  if (/\b(?:land\w*|come down|touch(?:ing)? down|falls?)\b/i.test(t) && /\b(?:soft\w*|gentl\w*|safe\w*|absorb\w*|cushion\w*)\b/i.test(t)) s.soft = 'At the end of the flight the hero draws the motion back out into the gem, exactly as much as went in, so whatever flew comes down softly and nobody is hurt. Tell the flight and the landing both, and where they come down.';
  const n = list(w.party).reduce((a, p) => a + (p.count || 1), 0); if (!n || !COMPANY.test(t)) return s;
  s.mass = 50 + 70 * n; s.thing = `the ${HOWMANY[n + 1] || n + 1} of you`; s.id = undefined; s.unweighed = false; s.group = true;
  s.energy = tidy(s.form === 'push' ? 0.5 * s.mass * s.speed ** 2 : s.mass * 10 * s.height);
  return s;
}
/* "Fly back to the castle": which place the hero has been to is meant. spots: [{ id, name }]. */
export function flownTo(text, spots) {
  const m = String(text || '').toLowerCase().match(/\b(?:back to|to|into|toward|towards)\s+(?:the |a |my |our )?([^,.;!?]+)/); if (!m) return null;
  const said = m[1], named = r => spots.find(p => r.test(p.name.toLowerCase()))?.id;
  if (/\b(?:castle|palace)\b/.test(said)) return named(/king['’]s hall|palace/) || named(/king['’]s/) || named(/castle/) || null;
  const words = said.split(/[^a-z]+/).filter(x => x.length > 2 && !['the', 'and', 'with', 'back', 'leaving', 'everyone', 'else', 'behind', 'king'].includes(x));
  let best = null, most = 0; for (const p of spots) { const n = p.name.toLowerCase(), hits = words.filter(x => new RegExp(`\\b${x}\\b`).test(n)).length, score = hits ? hits * 2 + (/\byard\b/.test(n) ? 1 : 0) : 0; if (score > most) { most = score; best = p.id; } }
  return best;
}
export const heldIn = gems => tidy(gems.reduce((n, g) => n + g.held, 0));

// Where the energy would run: gems if they can do it, else the heart.
export function route(w, s) {
  const flow = FORMS[s.form]?.flow || 'give', mine = gemsMeant(w, flow === 'give' ? s.from : s.to);
  const named = x => x && !mine.length && !/^(me|my|myself|self|heart|my heart|gem|my gem|none|unknown|unsaid)$/i.test(x);
  const src = flow === 'give' && named(s.from) ? s.from : '';
  const dst = flow === 'take' && named(s.to) ? s.to : '';
  const unsaid = flow === 'take' && !line(s.to, 60).replace(/^(none|unknown|unsaid)$/i, '');
  const through = !!src || !!dst || unsaid, room = through || flow === 'take', can = g => room ? gemRoom(g) : g.held;
  const one = l => l.filter(g => can(g) >= s.energy).sort((a, b) => a.cap - b.cap)[0], sum = l => tidy(l.reduce((n, g) => n + can(g), 0));
  // One gem if one will do, the ones they named first. Otherwise several share it, except when energy only passes through.
  const pick = l => { const g = one(l); if (g) return [g]; return !through && l.length > 1 && sum(l) >= s.energy ? l : null; }, gems = (mine.length && pick(mine)) || pick(list(w.gems)) || [];
  let left = s.energy; const shares = gems.map(gem => { const n = tidy(Math.min(left, can(gem))); left = tidy(left - n); return { gem, n }; }).filter(x => x.n > 0);
  return { flow, src, dst, unsaid, through, gem: gems[0] || null, shares };
}
// Only a gem that has to take energy in can be forced past what it can bear. One that gives simply runs dry.
export function forced(w, s) { const r = route(w, s); if (r.gem || !w.gems.length || (r.flow === 'give' && !r.through)) return null; const mine = gemsMeant(w, r.flow === 'give' ? s.from : s.to); return (mine.length ? mine : w.gems).slice().sort((a, b) => gemRoom(b) - gemRoom(a))[0]; }
// The most the hero could move this way without their heart.
export function capacity(w, s) { const r = route(w, { ...s, energy: 0 }), mine = gemsMeant(w, r.flow === 'give' ? s.from : s.to), l = mine.length ? mine : w.gems; return r.through ? Math.max(0, ...l.map(gemRoom)) : l.reduce((n, g) => n + (r.flow === 'take' ? gemRoom(g) : g.held), 0); }

// Before casting. Numbers only for the laws the player knows; a feeling for the rest.
const together = l => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} and ${l.at(-1)}`;
export function weigh(w, s) {
  const r = route(w, s), total = w.strain + s.energy, gems = w.laws.includes('gem'), used = r.shares.map(x => x.gem), names = together(used.map(g => g.name)), f = forced(w, s);
  const short = !r.gem && gems && w.gems.length && r.flow === 'give' ? heldIn(w.gems) : undefined;
  const asked = gemsMeant(w, r.flow === 'give' ? s.from : s.to), swapped = r.gem && asked.length && !used.some(g => asked.includes(g)) ? `${together(asked.map(g => g.name))} cannot do this, so ${names} would do it instead. ` : '';
  return { ...(swapped ? { swapped: swapped.trim() } : {}), energy: s.energy, via: r.gem ? 'gem' : 'heart', ...(short !== undefined ? { short } : {}),
    gem: r.gem ? { name: names, many: used.length > 1, ...(gems ? { cap: tidy(used.reduce((n, g) => n + g.cap, 0)), held: heldIn(used) } : {}) } : null,
    heart: w.laws.includes('heart') ? { limit: HEART_LIMIT, used: Math.round(w.strain) } : null,
    feel: r.gem ? `${names} ${used.length > 1 ? 'grow' : 'grows'} warm against your skin.` : total < FELT ? 'It feels light. You could do this all day.' : total <= HEART_LIMIT ? 'It is heavy, right behind your ribs.'
      : total <= 300 ? 'Everything in you pulls back from it.' : 'It is like looking up at a falling mountain.',
    force: f ? { name: f.name, ...(gems ? { room: tidy(gemRoom(f)) } : {}) } : null };
}

export function cast(w, s, quality, place) {
  const r = route(w, s), f = FORMS[s.form], known = w.book.includes(s.form), out = { worked: true, died: false, notes: [], news: [] }, before = w.strain;
  const law = id => { const n = learn(w, id); if (n) out.news.push(n); };
  if (r.gem) {
    law('gem');
    for (const { gem, n } of r.shares) {
      if (!r.through && !s.soft) gem.held = tidy(gem.held + (r.flow === 'take' ? n : -n));
      out.notes.push(s.soft ? `${n} joules came out of ${gem.name} for the ${s.recover ? 'work' : 'flight'} and went back into it ${s.recover ? 'afterward' : 'at the landing'}. It still holds ${gem.held}.` : `${n} joules ${r.through ? 'ran through' : r.flow === 'take' ? 'went into' : 'came out of'} ${gem.name}. It now holds ${gem.held} of ${gem.cap}.`);
    }
  } else {
    w.strain = tidy(w.strain + s.energy);
    if (w.strain > HEART_LIMIT) {
      out.died = true; out.worked = false; law('heart'); if (before > 0) law('adds');
      out.notes.push(`${s.energy} joules went through the heart, which can bear ${HEART_LIMIT}. It stopped.`);
      return out;
    }
    out.notes.push(w.strain < FELT ? `${s.energy} joules went through the heart. Not even felt.`
      : w.strain < 40 ? `${s.energy} joules went through the heart. It stutters and the room tilts.`
      : `${s.energy} joules went through the heart. Knees buckle, vision goes dark at the edges, almost knocked out.`);
    if (w.strain >= FELT) { law('heart'); if (before > 0) law('adds'); }
  }
  if (w.missed) law('touch');            // it failed at a distance, and now it has worked by touch
  if (r.unsaid) law('home');
  if (quality === 'close') law('wobble');
  if (r.src) out.notes.push(`The energy was drawn out of ${r.src}, which lost exactly that much.`);
  if (r.dst) out.notes.push(`The energy went into ${r.dst}, which now has exactly that much more.`);
  if (r.unsaid && !r.gem) out.notes.push('Nobody said where the energy should go, so the heart kept it.');
  if (r.unsaid && r.gem) out.notes.push(`Nobody said where the energy should go. It leapt into the most fragile thing here: ${fragile(place)}.`);
  if (quality === 'close') out.notes.push('The number was a little off, so the spell wobbled: it works, but clumsily.');
  if (f && !known) { w.book.push(s.form); out.learned = s.form; }
  return out;
}

// A wrong number: reality pushes back.
export function backfire(w) { w.health = Math.max(1, w.health - 10); }

/* ── Reflexes: math facts ───────────────────────────────────── */
export const RISK = { easy: { n: 4, hurt: 0 }, fair: { n: 6, hurt: 8 }, hard: { n: 8, hurt: 18 }, desperate: { n: 10, hurt: 35 } };
export function gradeReflex({ right, wrong, ms, pace }, n) {
  const r = int(right, 0, n, 0), bad = int(wrong, 0, 99, 0), acc = r / Math.max(1, r + bad);
  const speed = num(ms, 0, 1e6, 1e6) / Math.max(1, n) / clamp(num(pace, 800, 15000, 6000), 800, 15000);
  if (r < n * 0.6 || acc < 0.55) return 'fail';
  if (acc === 1 && speed <= 1) return 'brilliant';
  if (acc >= 0.85 && speed <= 1.6) return 'good';
  return 'rough';
}
export function reflexHurt(risk, grade) { const h = RISK[risk].hurt; return grade === 'fail' ? h : grade === 'rough' ? Math.round(h / 2) : 0; }

/* ── Fights ─────────────────────────────────────────────────── */
export const FOE_ART = ['rat', 'wolf', 'bat', 'spider', 'bandit', 'thief', 'golem', 'serpent', 'lurker'];
export function foeOf(v) {
  const t = int(v?.toughness, 1, 5, 2);
  return { name: line(v?.name, 40) || 'the attacker', art: FOE_ART.includes(v?.art) ? v.art : null, tough: t, hp: 5 + t * 5, hit: 5 + t * 3 };
}
export const weaponBonus = w => w.items.reduce((m, i) => Math.max(m, i.weapon || 0), 0);

/* ── What the AI says changed ───────────────────────────────── */
const FEEL = ['trust', 'affection', 'respect', 'fear', 'debt'], MOOD = ['fear', 'anger', 'joy', 'sadness'], VALUES = ['greed', 'honesty', 'courage', 'kindness', 'ambition'];
const nudge = (box, key, d, cap, lo, hi) => { const n = Number(d); if (Number.isFinite(n) && n) box[key] = clamp(Math.round((box[key] || 0) + clamp(n, -cap, cap)), lo, hi); };

// Every painted stranger, and what the storyteller is told about them.
export const LOOKS = { 'child-boy': 'a boy', 'child-girl': 'a girl', trickster: 'a grinning freckled boy of about fourteen', 'old-woman': 'a kind old woman', 'old-man': 'an old man', grandmother: 'a stern old woman', farmer: 'a farmer or working man', 'farmer-woman': 'a farm woman', blacksmith: 'a smith or strong man', fisherman: 'a fisherman or ferryman', 'baker-woman': 'a baker or innkeeper, woman', weaver: 'a weaver or craftswoman', shopkeeper: 'a shopkeeper or innkeeper, man', peddler: 'a peddler or traveling man', 'rich-woman': 'a rich merchant woman', king: 'the king', clerk: 'a clerk or official, man', lady: 'a noble lady', robber: 'a masked robber', brute: 'a big rough man', 'robber-woman': 'a hooded woman with a knife', 'mage-woman': 'an old woman mathemage', 'wounded-man': 'a wounded young man in a gray robe', bard: 'a wandering bard', guard: 'a soldier or guard', fairy: 'a bright fairy', 'dark-fairy': 'a dark fairy', gnome: 'a gnome or dwarf', ogre: 'an ogre', troll: 'a troll', giant: 'a giant' };
const FRESH = { f: ['Wren', 'Bettany', 'Sorrel', 'Nessa', 'Ida', 'Linnet', 'Orla', 'Greta', 'Thea', 'Juniper', 'Mabel', 'Rosalind', 'Agnes', 'Brida', 'Clemence', 'Della', 'Edith', 'Fern', 'Gwen', 'Hattie', 'Isolde', 'Joan', 'Kestrel', 'Lettice', 'Maud', 'Nell', 'Olive', 'Petra', 'Runa', 'Sibyl', 'Tansy', 'Una', 'Verity', 'Willa', 'Ysolt'], m: ['Corin', 'Bram', 'Alder', 'Jory', 'Wat', 'Osric', 'Fenn', 'Gareth', 'Ned', 'Rufus', 'Silas', 'Dunstan', 'Aldous', 'Barnaby', 'Cuthbert', 'Declan', 'Edgar', 'Fulk', 'Godric', 'Harald', 'Inigo', 'Jasper', 'Kit', 'Lambert', 'Miles', 'Noll', 'Oswin', 'Perkin', 'Quentin', 'Roland', 'Simkin', 'Thurstan', 'Ulric', 'Walter', 'Yorick'] };
// When even those are used up, a name is put together.
const freshName = (woman, known) => FRESH[woman ? 'f' : 'm'].find(n => !known.has(n.toLowerCase())) || ['Al', 'Ber', 'Cor', 'Dun', 'Ed', 'Gar', 'Hal', 'Is', 'Mar', 'Os', 'Ros', 'Wil'].flatMap(a => (woman ? ['ina', 'eth', 'wyn', 'ora', 'lin', 'essa', 'ild', 'anne'] : ['win', 'mund', 'bert', 'ric', 'den', 'ley', 'stan', 'on']).map(b => a + b)).find(n => !known.has(n.toLowerCase())) || `${woman ? 'Annis' : 'Hob'} the ${known.size}th`;
export const firstName = n => line(n, 40).replace(/^(the|a|an|old|young|little|big|mother|father|brother|sister|master|mistress|captain|sergeant|lieutenant|lady|lord|sir) /i, '').split(/[ ,]/)[0].toLowerCase();
export const isWoman = p => { const t = ` ${line(p?.name, 40)} ${line(p?.core, 900)} `.toLowerCase(), n = re => (t.match(re) || []).length; const head = t.slice(0, 150).match(/\b(woman|girl|widow|lady|queen|grandmother|sister|aunt|mother|man|boy|son|father|king|brother|uncle)\b/)?.[1]; const she = n(/\b(she|her|hers)\b/g), he = n(/\b(he|his|him)\b/g); return she === he ? /woman|girl|widow|lady|queen|mother|sister|aunt/.test(head || '') : she > he; };
export function newPerson(p, id) {
  const pick = (src, keys, lo, hi, d) => Object.fromEntries(keys.map(k => [k, int(src?.[k], lo, hi, d)]));
  const mood = pick(p.mood, MOOD, 0, 10, 2);
  return { id, name: line(p.name, 40), core: line(p.core, 900), values: pick(p.values, VALUES, 0, 10, 5), mood, rest: { ...mood }, feel: pick(p.feel, FEEL, -10, 10, 0),
    mem: list(p.mem).map(m => line(m, 140)).filter(Boolean).slice(0, 4), ...Object.fromEntries([['wants', 200], ['can', 160], ['loyal', 60]].map(([k, n]) => [k, line(p[k], n)]).filter(([, v]) => v)), ...(Number(p.count) > 1 ? { count: Math.round(Number(p.count)) } : {}), ...(p.prov ? { prov: true } : {}), with: false, state: 'ok', roam: list(p.roam), ...(LOOKS[p.looks] ? { looks: p.looks } : {}) };
}
// Two lines saying nearly the same thing: the newer one replaces the older.
const words = s => new Set(line(s, 200).toLowerCase().match(/[a-z]{4,}/g) || []);
export function alike(a, b) { const x = words(a), y = words(b); if (!x.size || !y.size) return false; let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.min(x.size, y.size) >= 0.6; }
const addLine = (arr, text, cap) => arr.filter(o => !alike(o, text)).concat(text).slice(-cap);
const numbered = (v, letter) => new Set(list(v).map(x => parseInt(String(x).replace(new RegExp(`^${letter}`, 'i'), ''), 10) - 1));

const CARRY = 15;                     // kilograms, the heaviest thing a hero can pocket or shoulder
const HOARD = /\b(?:bag|pouch|sack|purse|box|handful|hoard)\b.*\b(?:cut stones|gems?|gemstones?|jewels)\b/i, HOARDED = [['a blue gem', 500], ['an amber gem', 250], ['a violet gem', 250]];
const GEMLIKE = /\b(gem|gemstone|ruby|emerald|sapphire|diamond|opal|garnet|amethyst|topaz)\b/i;
const OUT_PAGES = 6;                  // how long someone stays knocked out
export function passTime(w, people) {  // once for every hero turn
  for (const p of people) if (p.state === 'out' && --p.wakes <= 0) p.state = 'ok';
  w.turn = (w.turn || 0) + 1;
}
export const awake = p => (p.state || 'ok') === 'ok';
export function fadeMoods(people) { for (const p of people) for (const k of MOOD) p.mood[k] += Math.sign((p.rest?.[k] ?? 2) - p.mood[k]); }

/* w: the world. place: where the hero is. here: the people present.
   outcome: 'won' when a challenge was just passed, 'lost' when failed, else null.
   teacher: true when someone who may explain the laws is here and awake. */
// The lists say where things are, so a fact that says it too would only go stale.
export const tellsWhere = (fact, name) => new RegExp(`\\b${kindOf(name).replace(/[^\p{L}\p{N}-]/gu, '')}\\b`, 'iu').test(fact) && /\b(has|have|holds?|keeps?|carr(?:y|ies)|wears?|hangs?|lies|sits|pocket|belt|apron|cord|string|hook|rack)\b/i.test(fact);
export const keyHeld = (w, here, x) => !!x.key && (w.items.some(i => i.id === x.key) || here.some(p => p.with && awake(p) && list(p.holds).some(i => i.id === x.key)));
export const inTheWay = (x, name) => new RegExp(`\\b${kindOf(name).replace(/[^\p{L}\p{N}-]/gu, '') || '~'}\\b`, 'iu').test(x.blocked);
// What the hero and those with them can lift or shift with their hands, in kilograms.
export const strengthOf = party => 25 + list(party).filter(awake).reduce((n, p) => n + (/^(child|trickster)/.test(p.looks || '') ? 15 : 45), 0);
// Sliding a thing along the floor takes far less than lifting it.
export const SLIDE = 3.5, slides = text => /\b(push|pull|shove|move|drag|roll|slide|shift|shoulder|haul|tug)\w*\b/i.test(text) && !/\b(lift|raise|hoist)\w*\b/i.test(text);
// Nobody can put a hand on what sits on the far side of a door.
const inReach = x => x.blocked && !x.key && kgIn(x.blocked) && !/\b(far|other) side\b/i.test(x.blocked);
const HEAVE = /\b(lift|raise|heave|hoist|push|pull|shove|pry|force|swing|move|drag|roll|haul|tear|wrench|kick|shoulder|tug|yank)\w*\b/i, BYMAGIC = /\b(magic\w*|mathemagic\w*|spells?|joules?|cast|numbers?|count\w*|energy|wave|friction)\b/i;
const BULK = /\b(grille|grate|stone|block|slab|trunk|log|oak|bar|beam|boulder|rock|rocks|rubble|cart|wagon|barrel|table|crate|plank|door|gate|portcullis|branch|tree|chest|bench|wheel|net|chain)s?\b/gi;
// Is this plain muscle on whatever blocks a way out? Then no mathemagics is needed.
export function handsOn(text, place, been = []) {
  if (!HEAVE.test(text) || BYMAGIC.test(text)) return null; const said = new Set((text.match(BULK) || []).map(s => s.toLowerCase().replace(/s$/, '')));
  for (const x of list(place.exits).slice().sort((a, b) => been.includes(a.id) - been.includes(b.id))) if (inReach(x)) { const b = [...(x.blocked.match(BULK) || []), ...(x.name.match(BULK) || [])].map(b => b.toLowerCase().replace(/s$/, '')).find(b => said.has(b)); if (b) return { x, kg: kgIn(x.blocked), thing: b }; }
  return null;
}
export function openWay(w, x) { x.blocked = ''; w.tries = 0; return `The way is open: ${x.name}.`; }
const MOTION = /\b(?:grinding|swinging|rolling|falling|toppling|rattling|creaking|closing|opening|sliding|spinning|tumbling|rising|dropping|swaying|slamming|splintering|cracking|moving|lifting)\b/i;
const MOST_GEMS = 24;
export function applyChanges(w, place, here, raw, outcome, teacher = false, oneOfAKind = () => false) {
  const c = raw && typeof raw === 'object' ? raw : {}, news = [];
  const who = id => here.find(p => p.id === id) || find(here, id);
  // Someone new steps in and is remembered as a person from then on.
  for (const a of list(c.arrive).slice(0, 8)) {
    if (!a?.name || who(a.id) || who(a.name) || !a.core || here.length >= 24) continue;
    const p = newPerson({ ...a, mem: [] }, `x${Date.now().toString(36)}${here.length}`); place.people.push(p); here.push(p);
    // One of a group who turns out to be somebody is counted once.
    const g = a.from && here.find(q => q.id === a.from && q.count); if (!g) continue;
    Object.assign(p, { with: g.with, feel: { ...g.feel }, ...(g.loyal ? { loyal: g.loyal } : {}) });
    if (--g.count < 1) { for (const l of [place.people, w.party || [], here]) { const i = l.indexOf(g); if (i >= 0) l.splice(i, 1); } }
  }
  for (const ch of list(c.people).slice(0, 14)) {
    const p = who(ch?.id); if (!p || p.state === 'dead') continue;
    // Death needs a cause: a fight, risk or spell that worked, or someone already helpless.
    if (ch.state === 'out' || (ch.state === 'dead' && (outcome === 'won' || p.state === 'out'))) {
      if (ch.state === 'dead') { p.state = 'dead'; p.with = false; news.push(`${p.name} is dead.`); continue; }
      if (p.state !== 'out') { p.state = 'out'; p.wakes = OUT_PAGES; news.push(`${p.name} is out cold.`); }
    } else if (ch.state === 'ok') { p.state = 'ok'; delete p.hurt; } else if (ch.state === 'hurt' && awake(p)) p.hurt = true;
    for (const k of MOOD) nudge(p.mood, k, ch.mood?.[k], 4, 0, 10);
    for (const k of VALUES) nudge(p.values, k, ch.values?.[k], 1, 0, 10);
    // "The young rider" turns out to be called something.
    const real = line(ch.name, 40); if (/^\p{Lu}/u.test(real) && /^(the|a|an) /i.test(p.name) && !here.some(q => q !== p && firstName(q.name) === firstName(real))) p.name = real;
    const since = line(ch.since, 90); if (since) p.since = addLine(list(p.since), since, 4);
    if (ch.joins === true && !p.with && awake(p) && p.feel.trust > -3) { p.with = true; news.push(`${p.name} is with you now.`); }
    if (p.with && ((ch.leaves && awake(p)) || p.feel.trust <= -4)) { p.with = false; news.push(`${p.name} has left you.`); }
    if (ch.leaves && !p.with && awake(p)) p.gone = line(ch.leaves === true ? '' : ch.leaves, 60) || 'away';
  }
  // Told to wait here, or parting ways: they do not come along at the next door.
  for (const id of list(c.stay).slice(0, 8)) { const p = who(id); if (p?.with) { p.with = false; news.push(`${p.name} stays behind.`); } const t = !p && find(place.things, id); if (t) delete t.along; }
  let paid = false;
  const moves = list(c.move).concat(list(c.take).map(t => ({ ...t, to: 'hero' })), list(c.lose).map(n => ({ name: n, to: 'gone', mine: true })), list(c.gone).map(n => ({ name: n, to: 'gone', loose: true })));
  for (const m of moves.slice(0, 24)) {
    if (!m?.name) continue;
    const to = /^(hero|you|me)$/i.test(m.to) ? 'hero' : /^gone$/i.test(m.to) ? 'gone' : who(m.to) || 'here';
    // Where it is now. Each thing is in one place, so it leaves there when it arrives.
    const spots = [m.loose || to === 'hero' ? null : w.items, m.loose || to === 'hero' ? null : w.gems, m.mine || to === 'here' ? null : place.things, ...(m.mine || m.loose ? [] : here.filter(p => p !== to).map(p => (p.holds ||= [])))].filter(Boolean);
    const box = spots.find(b => find(b, m.name)), src = box && find(box, m.name), giver = who(m.from);
    if (src && to !== 'gone' && src.mass > CARRY && to !== 'here') continue;
    if (src && to === 'gone' && box === place.things && src.joules) continue;
    if (!src) {
      // Something new may only come from somebody, and never a second one of what is already known.
      const found = /^found$/i.test(m.from) && to !== 'here' && to !== 'gone';
      // Out of the hero's own hands to a friend: theirs, even if a like one is elsewhere.
      if (typeof to === 'object' && /^(hero|you|me)$/i.test(m.from)) { if (find(to.holds, m.name) || (GEMLIKE.test(m.name) && list(to.holds).some(t => t.joules > 0)) || oneOfAKind(m.name)) continue; }
      else if ((!found && (to !== 'hero' || !giver)) || find(w.items, m.name) || find(w.gems, m.name) || find(place.exits, m.name) || find(here, m.name) || oneOfAKind(m.name)) continue;
    }
    const got = src || { name: line(m.name, 40), mass: num(m.mass, 0.01, CARRY, 0.5) };
    // A bag of stones is the stones: each one is a gem the hero can draw on.
    if (to === 'hero' && !got.coins && HOARD.test(got.name)) {
      if (src) box.splice(box.indexOf(src), 1);
      for (const [name, cap] of HOARDED) { if (w.gems.length >= MOST_GEMS || find(w.gems, name)) continue; w.gems.push({ id: `${name.replace(/\W+/g, '-')}-${Date.now().toString(36)}`, name, mass: 0.05, cap, held: cap }); news.push(w.laws.includes('gem') ? `You have ${name}. It holds ${cap} of ${cap} joules.` : `You have ${name}.`); }
      continue;
    }
    if (!src && GEMLIKE.test(got.name)) { if (to === 'hero' && w.gems.length >= MOST_GEMS) continue; const cap = [100, 150, 200][got.name.length % 3]; Object.assign(got, { mass: 0.05, joules: cap, held: m.held === 'full' ? cap : m.held === 'half' ? cap / 2 : 0 }); } if (src) box.splice(box.indexOf(src), 1);
    if (box === w.items || box === w.gems) news.push(`You no longer have ${got.name}.`);
    if (to === 'gone') continue;
    delete got.now; delete got.spot; got.name = got.name.replace(/ (on|in|at|under|by) the .*$/, '');
    if (to === 'hero') {
      if (got.coins) { w.coins += got.coins; paid = true; news.push(`+${got.coins} coins`); }
      else if (got.joules || got.cap) { w.gems.push({ id: got.id, name: got.name, mass: got.mass, cap: got.joules || got.cap, held: got.held || 0 }); news.push(w.laws.includes('gem') ? `You have ${got.name}. It can hold ${got.joules || got.cap} joules.` : `You have ${got.name}.`); }
      else { w.items.push({ ...got, height: 0, speed: 0 }); news.push(`You have ${got.name}.`); }
    } else { const t = got.cap ? { id: got.id, name: got.name, mass: got.mass, joules: got.cap, held: got.held, height: 0, speed: 0, fragile: 6 } : got; if (to === 'here') place.things.push({ fragile: 3, ...t, height: 0, speed: 0 }); else (to.holds ||= []).push(t); }
  }
  const coins = int(c.coins, -500, 15, 0); if (coins && !(paid && coins > 0)) { const was = w.coins; w.coins = Math.max(0, w.coins + coins); if (w.coins !== was) news.push(w.coins > was ? `+${w.coins - was} coins` : `−${was - w.coins} coins`); }
  // The AI can bruise, never kill.
  const hurt = int(c.hurt, 0, 10, 0); if (hurt) w.health = Math.max(5, w.health - hurt);
  for (const id of list(c.open).slice(0, 3)) {
    const x = place.exits.find(e => e.id === id) || find(place.exits, id); if (!x?.blocked) continue;
    const helper = !x.key && ((inReach(x) && kgIn(x.blocked) <= strengthOf(here.filter(p => p.with))) || here.some(p => awake(p) && (p.feel.trust >= 3 || p.feel.debt >= 5 || p.feel.fear >= 7)));
    if (outcome === 'won' || helper || keyHeld(w, here, x)) news.push(openWay(w, x));
  }
  // Somebody said where a way leads, or a hidden one was found.
  for (const id of list(c.told).slice(0, 3)) { const x = place.exits.find(e => e.id === id); if (x) x.told = true; }
  for (const id of list(c.found).slice(0, 1)) { const x = list(place.hidden).find(e => e.id === id) || find(list(place.hidden), id); if (x) { x.known = true; news.push(`You have found a way: ${x.name}.`); } }
  // Things remember what happened to them. One new thing a page may come to light.
  // Motion does not last. What was swinging or grinding a page ago has stopped unless this page says it goes on.
  const said = new Set();
  for (const t of list(c.things).slice(0, 5)) { const n = line(t?.name, 50), at = n && line(t?.now, 120) && (find(place.things, n) || find(place.exits, n)); if (at) said.add(at); }
  for (const x of list(place.things).concat(list(place.exits))) if (!said.has(x) && MOTION.test(x.now || '')) { delete x.now; if (x.speed) x.speed = 0; }
  const doing = line(c.doing, 300); if (doing) place.trouble = doing;
  let fresh = 0;
  for (const t of list(c.things).slice(0, 5)) {
    const name = line(t?.name, 50), now = line(t?.now, 120); if (!name || !now) continue;
    // Never a second copy of a door, a person or something in the hero's pack.
    if (find(here, name)) continue;
    const at = find(w.items, name) || find(place.things, name) || heldBy(here, name)?.t || find(place.exits, name);
    if (at) { at.now = now; if (at.spot && at.id) shift(at); }
    else if (Number(t.mass) > 0 && place.things.length < 14 && !oneOfAKind(name) && !fresh++) place.things.push({ name, mass: num(t.mass, 0.001, 500, 1), height: 0, speed: 0, fragile: 3, now });
  }
  // What the hero has promised.
  const kept = numbered(c.kept, 'P'); w.promises = w.promises.filter((_, i) => !kept.has(i));
  const vow = line(c.promise, 90); if (vow) w.promises = addLine(w.promises, vow, 5);
  if (['day', 'evening', 'night', 'storm'].includes(c.sky)) w.sky = c.sky;
  if (teacher) for (const id of list(c.taught).slice(0, 2)) {
    if (FORMS[id] && !w.book.includes(id)) { w.book.push(id); news.push(`New page in your spellbook: ${FORMS[id].name}`); }
    else if (LAWS[id] && !w.laws.includes(id)) { w.laws.push(id); news.push(`New rule in your spellbook: ${LAWS[id].name}`); }
  }
  return news;
}

/* ── Somebody or something the story needs at once ────────────
   The storyteller says only what it is. The numbers and the usual belongings come from here. */
const TRADES = [[/\b(smith|forge)\w*/i, 'blacksmith', ['a smithing hammer', 2]], [/\b(guard|soldier|watch\w*|sentry)\b/i, 'guard', ['a spear', 2.5]], [/\b(innkeeper|baker|cook)\b/i, 'shopkeeper', ['a flour-dusted cloth', 0.2]], [/\b(fish\w*|ferry\w*)\b/i, 'fisherman', ['a coil of line', 1]], [/\b(farm\w*|shepherd|miller)\b/i, 'farmer', ['a wooden staff', 1.5]], [/\b(clerk|scribe|official)\b/i, 'clerk', ['a ledger', 1]], [/\b(peddler|trader|merchant)\b/i, 'peddler', ['a pack of small goods', 8]]];
const LOADS = [[/\b(coin|ring|key|nail|needle|letter|paper|feather|button)s?\b/i, 0.05], [/\b(knife|cup|bowl|book|candle|apple|bottle|jar|cloth)s?\b/i, 0.5], [/\b(rope|lantern|hammer|axe|pot|bucket|stool|spade|shovel)s?\b/i, 3], [/\b(chair|ladder|sack|crate|basket|plank)s?\b/i, 9], [/\b(table|barrel|chest|bench|door|bed)s?\b/i, 40], [/\b(boat|cart|wagon|boulder|horse|cow|log|tree)s?\b/i, 250]];
export function fromTemplate(want, id) {
  const all = `${want.name || ''} ${want.what}`;
  if (want.kind === 'thing') return { id, name: line(want.name || want.what, 50), mass: LOADS.find(([re]) => re.test(all))?.[1] ?? 1, height: 0, speed: 0, fragile: 3, prov: true };
  const t = TRADES.find(([re]) => re.test(all)), she = isWoman({ name: want.name, core: want.what }), kid = /\b(child|boy|girl|kid)\b/i.test(all), old = /\bold|elderly\b/i.test(all);
  const looks = LOOKS[want.looks] ? want.looks : kid ? (she ? 'child-girl' : 'child-boy') : she ? (old ? 'old-woman' : 'farmer-woman') : t?.[1] || (old ? 'old-man' : 'farmer');
  const p = newPerson({ name: want.name || want.what.split(/[,.]| who | with /)[0], core: want.what, looks, count: want.kind === 'group' ? want.count || 6 : 0, prov: true }, id); if (t && want.kind === 'person') p.holds = [{ id: `${id}.gear`, name: t[2][0], mass: t[2][1], height: 0, speed: 0, fragile: 2 }]; return p;
}

/* ── Places that make themselves ────────────────────────────── */
export const LANDS = {
  wood: 'a bright old forest', heartwood: 'a dark, sick forest', road: 'a lonely road', river: 'a riverbank', marsh: 'a marsh', village: 'a small village',
  bridge: 'a bridge and its crossing', foothills: 'high rocky hills', mine: 'an old mine', forge: 'a forge or workshop', city: 'a crowded town', rooftops: 'the rooftops of a town',
  shore: 'a cold shore', temple: 'a ruin nobody visits', crystal: 'a cave of crystals', fort: 'the gate or yard of a fort or castle', field: 'open farmland', camp: 'a camp or hideout in the woods',
  cottage: 'the inside of a cottage, one room', tavern: 'the common room of an inn', shop: 'the inside of a small shop', tower: 'a round room in an old tower', hall: 'a grand hall in a great house', cave: 'the inside of a natural cave',
};
// The name of a way out says where it leads: "the inn door" opens on an inn. Only the start of the name
// counts, so "a path past the inn" is still a path.
const INDOORS = [[/\b(inn|tavern|alehouse|taproom)\b/, 'tavern'], [/\b(forge|smithy|workshop)\b/, 'forge'], [/\b(shop|store|bakery|apothecary)\b/, 'shop'], [/\b(cottage|hut|cabin|farmhouse|house)\b/, 'cottage'], [/\btower\b/, 'tower'], [/\b(great|grand|throne|banquet) (hall|room)\b|\bmanor\b/, 'hall'], [/\b(fort|fortress|castle|keep|garrison|stronghold)\b/, 'fort'], [/\b(camp|hideout|lair)\b/, 'camp'], [/\b(cave|cavern)\b/, 'cave'], [/\bmine ?(shaft|entrance|mouth)?\b/, 'mine']];
export const landOf = name => { const n = String(name || '').toLowerCase(); if (/^back to /.test(n) || /\b(path|road|track|trail|lane|street)\b/.test(n.split(/ (?:to|into|of|toward|towards) /)[0])) return null; const head = n.split(/ (?:toward|towards|past|near|above|below|beyond|by|behind|from|with|under) /)[0]; return INDOORS.find(([re]) => re.test(head))?.[1] || null; };
export const INDOORS_LAND = new Set(['cottage', 'tavern', 'shop', 'tower', 'hall', 'cave', 'mine', 'forge', 'crystal']);
const NEAR = { cell: ['mine'], mine: ['mine', 'crystal', 'foothills', 'cave'], wood: ['heartwood', 'road', 'river', 'village', 'temple', 'cottage', 'cave'], heartwood: ['wood', 'marsh', 'temple'], road: ['village', 'bridge', 'wood', 'foothills', 'city'],
  river: ['bridge', 'marsh', 'village', 'wood'], marsh: ['river', 'heartwood', 'temple', 'shore'], village: ['road', 'forge', 'wood', 'river', 'cottage', 'tavern', 'shop'], bridge: ['road', 'river', 'city'], foothills: ['mine', 'road', 'temple', 'cave', 'tower'],
  forge: ['village', 'city'], city: ['rooftops', 'forge', 'road', 'shore', 'tavern', 'shop', 'hall'], rooftops: ['city', 'tower'], shore: ['city', 'marsh', 'temple', 'cave'], temple: ['crystal', 'heartwood', 'foothills', 'tower'],
  fort: ['road', 'tower', 'hall', 'village'], field: ['road', 'village', 'cottage', 'river'], camp: ['wood', 'river', 'road'],
  cottage: ['village', 'wood', 'road'], tavern: ['village', 'road', 'city'], shop: ['village', 'city'], tower: ['foothills', 'temple', 'wood'], hall: ['city', 'road'], cave: ['foothills', 'wood', 'crystal'], crystal: ['mine', 'temple'] };
const TROUBLE = ['something here has lost all its friction', 'a thing that should be cold is warm, and getting warmer', 'a bridge, beam or wall was built by someone who could not work out the load', 'someone is being cheated by a merchant and suspects it',
  'a debt is owed and the numbers do not agree', 'someone is cursed and only knows the effect', 'the king\'s guards are searching for someone', 'something heavy has fallen where it must not stay', 'a beast has moved in and it is hungry, not evil',
  'a secret school teaches counting by nursery rhyme', 'two neighbors want the same thing and both are partly right', 'something was taken last night and the wrong person is blamed', 'water is rising a little every hour', 'a lock nobody can open guards something ordinary people need'];
const WANT = ['to be believed', 'to get home', 'money, quickly', 'to protect someone small', 'to be left alone', 'to be forgiven', 'to prove they are brave', 'to find a person who went east', 'to stop being afraid', 'revenge, though it is making them tired'];
const TWIST = ['the one who seems guilty is covering for someone', 'the kindest person here is hiding something', 'the danger was made by someone trying to help', 'someone here can count and is terrified of being caught', 'the obvious way in is the worst one', 'somebody has been here before the hero and left a mark'];
const STOCK = { name: ['a loose stone', 'a coil of rope', 'a wooden bucket', 'a fallen branch', 'a clay jug', 'a rusted nail', 'a squirrel'], mass: [3, 2, 1, 4, 1, 0.02, 0.3], fragile: [1, 2, 3, 3, 9, 1, 8] };

export function rollPlace(from, w, toward, rand = Math.random) {
  const pick = a => a[Math.floor(rand() * a.length)];
  const near = (NEAR[from] || Object.keys(LANDS)).filter(l => l !== from), land = LANDS[toward] ? toward : pick(near);
  const known = list(w.facts);
  return { land, trouble: pick(TROUBLE), want: pick(WANT), twist: pick(TWIST), link: known.length ? pick(known) : '', gem: w.made >= 1 && !w.gemGiven ? 100 : rand() < 0.12 ? pick([150, 250, 500]) : 0, next: [pick(NEAR[land] || near), pick(NEAR[land] || near)] };
}

// Sentences sometimes come back as a list instead of as one text.
export function prose(v) { if (typeof v === 'string' && /^\s*\[\s*"/.test(v)) try { v = JSON.parse(v); } catch { /* leave it */ } return Array.isArray(v) ? v.join(' ') : v; }
export function checkPlace(raw, roll, id, back, taken = []) {
  // Two people with one name confuse everybody, the storyteller most of all. A newcomer gets a fresh one.
  const known = new Set(taken.map(firstName)), text = ['name', 'look', 'trouble'];
  for (const p of list(raw?.people).filter(p => p?.name && p?.core)) {
    // Somebody who exists already was meant. They are where they are, and the words about them stay as they are.
    if (list(roll.met).some(q => firstName(q.name) === firstName(p.name) && (exactly(q.name, p.name) || alike(q.core, p.core)))) { raw.people = raw.people.filter(q => q !== p); continue; }
    const was = firstName(p.name); if (!known.has(was)) { known.add(was); continue; }
    const now = freshName(isWoman(p), known), swap = t => typeof t === 'string' ? t.replace(new RegExp(`\\b${was.replace(/[^\p{L}'-]/gu, '')}\\b`, 'giu'), now) : t; known.add(now.toLowerCase());
    for (const k of text) raw[k] = swap(raw[k]); for (const q of list(raw.people)) { if (q?.core) q.core = swap(q.core); if (q === p) q.name = swap(q.name); } for (const t of list(raw.things)) if (t?.name) t.name = swap(t.name);
  }
  const things = list(raw?.things).slice(0, 9).map(t => ({ name: line(t?.name, 50), mass: num(t?.mass, 0.001, 1e6, 1), height: num(t?.height, 0, 500, 0), speed: num(t?.speed, 0, 200, 0), fragile: int(t?.fragile, 0, 10, 3), ...(t?.weapon ? { weapon: int(t.weapon, 1, 3, 1) } : {}) })).filter(t => t.name);
  for (let i = 0; things.length < 5; i++) things.push({ name: STOCK.name[i], mass: STOCK.mass[i], height: 0, speed: 0, fragile: STOCK.fragile[i] });
  if (roll.gem) things.push({ name: line(raw?.gem, 50) || 'a dull blue gem', mass: 0.05, height: 0, speed: 0, fragile: 6, joules: roll.gem });
  const used = new Set([back?.id]);
  const exits = list(raw?.exits).slice(0, 3).map((e, i) => ({ id: `${id}-${i + 1}`, name: clip(e?.name, 60), blocked: line(e?.blocked, 120), land: landOf(e?.name) || roll.next[i] || roll.land, ...(e?.hidden ? { hidden: true } : {}) })).filter(e => e.name && !used.has(e.id));
  if (!exits.length) exits.push({ id: `${id}-1`, name: 'the path onward', blocked: '', land: roll.next[0] || roll.land });
  if (exits.every(e => e.hidden)) delete exits[0].hidden;
  if (exits.filter(e => !e.hidden).every(e => e.blocked)) exits.find(e => !e.hidden).blocked = '';      // never a dead end
  if (back) exits.push({ id: back.id, name: `back to ${back.name}`, blocked: '' });
  return { id, name: line(raw?.name, 60) || LANDS[roll.land], art: roll.land, look: line(prose(raw?.look), 600), trouble: line(raw?.trouble, 400), things, exits, people: list(raw?.people).slice(0, 1).filter(p => p?.name && p?.core && !roll.met?.some(q => q.core && alike(q.core, p.core))).map((p, i) => newPerson({ ...p, prov: true }, `${id}-p${i + 1}`)) };
}

/* ── Reading the AI's reply as it streams ───────────────────────
   First a line of JSON (the verdict), then the story, then === and
   a second JSON object (what changed). */
export function balanced(text) {
  const a = text.indexOf('{'); if (a < 0) return null;
  let d = 0, q = false, esc = false;
  for (let i = a; i < text.length; i++) {
    const c = text[i];
    if (q) { if (esc) esc = false; else if (c === '\\') esc = true; else if (c === '"') q = false; continue; }
    if (c === '"') q = true; else if (c === '{') d++; else if (c === '}' && --d === 0) return { from: a, to: i + 1 };
  }
  return null;
}
const parse = (text) => { const b = balanced(text); if (!b) return null; try { return JSON.parse(text.slice(b.from, b.to)); } catch { return null; } };

export const LEAD = new Set(['reflex', 'fight', 'spell', 'go']);
const LEAD_SENTENCES = 2;
// Lines the storyteller must not write: the hero's own lines, and dividers.
// The storyteller thinking aloud about its orders instead of telling the story.
const ALOUD = /\bthe verdict (?:below|above|is|follows|says)\b|\bfacts as given\b|\bthe wording says\b|\b(?:the|this|my) (?:JSON|prompt|briefing|instructions?)\b|\bas (?:the )?storyteller\b|\b(?:I|let me) (?:need|have|will|should|must)(?: to)? (?:write|tell|follow|continue|output)\b/i, HELD = 240;
// A list of suggestions is the game's to show, never part of the page.
const LISTED = /(?:^|\n)[ \t]*(?:ideas|options|choices|you could)[ \t]*:[\s\S]*$/i;
const STRAY = /^\s*(>.*|(HERO|PAGE|PEOPLE HERE|WAYS OUT|THE PLACE|THINGS HERE)\s*:.*|[-*_]{3,}\s*)$/;
// Sentences where the author steps out from behind the story.
const AUTHOR = /\bcorrect\w* (?:the )?verdict\b|\byou will see\b[^.!?]*\band nothing else\b|\bwhat the spell is aimed at\b|\bthe thing you want to [^.!?]*\bis\b[^.!?]*\bthe spell\b|\blisted (?:way|back|exit|place)|\bto a named place\b|^\s*no,? (?:that|this) is (?:wrong|not right)\b|\byou have not been here before\b|\bname is not (?:among|on|in)\b|\bnot (?:among|on) (?:the|your) lists?\b|\b(?:I(?: will|['’]ll| should| must| need to| am going to|['’]m going to)|let me) (?:keep|leave|stay|stick|have|make|bring|treat|use|write|show|let|put|end|start|begin|focus)\b[^.!?]*\b(?:page|scene|story|present|lists?|hero|reader|beat|moment)\b|\b(?:alone )?speaks next\b|\bwhat is actually (?:present|here)\b|\bthe next beat\b|\b(?:I['’]?m not going to|I am not going to|I won['’]t|I will not|I can(?:not|['’]t)|I['’]d rather not)\s+(?:write|describe|narrate|tell|show|depict|continue|finish)\b|\bI(?:['’]ll| will)? stop here\b|\bthe story (?:itself )?is (?:still )?open\b|\bthe (?:hero|storyteller|narrator|reader|player)\b|\b(?:the|this|last|next) page (?:below|above|shows?|says?|already|opens)\b|\bwhat (?:they|you) take in\b|\b(?:worked out or established|ways out list|people here:|the json)\b|^\s*(?:write|carry straight on)\b|\b[QFP]\d{1,2}\b/i;
// Where the private notes begin: the divider, a code fence, or the notes themselves when the divider was forgotten.
const NOTES = /(?:^|\n)\s*(?:={3,}|`{3})|(?:^|\n)\s*\{|\{\s*"[a-z]+"\s*:/;
const END = /[.!?…]+["”’'*)]*(?=\s|$)/g;
function ownWords(text) {
  let out = '', from = 0; const cuts = [...text.matchAll(END)].map(m => m.index + m[0].length); if (cuts.at(-1) !== text.length) cuts.push(text.length);
  for (const to of cuts) { const part = text.slice(from, to), m = AUTHOR.exec(part), quotes = m ? (text.slice(0, from + m.index).match(/["“”]/g) || []).length : 0; if (!m || quotes % 2) out += part; from = to; }
  return out;
}
function tidyStory(text, all) {
  const ls = text.split('\n');
  if (!all) { const last = ls.pop(); let end = 0; for (const m of last.matchAll(/[.!?…]+["”’'*)]*(?=\s)/g)) end = m.index + m[0].length; ls.push(last.slice(0, end)); }   // the sentence still being written waits
  // The first paragraph is read before any of it is shown.
  const first = ls.findIndex(l => l.trim()); if (!all && first >= 0 && !ls.slice(first + 1).length && ls[first].length < HELD) return ''; if (first >= 0 && ALOUD.test(ls[first])) ls[first] = '';
  return ls.join('\n').replace(LISTED, '').split('\n').filter(l => !STRAY.test(l)).map(l => ownWords(l.replace(/ ?\[[a-z0-9-]+\]/g, '').replace(/<\/?[a-z][\w-]*[^<>\n]{0,60}>(?:[^<>\n]{0,40}<\/[a-z][\w-]*>)?/gi, ''))).join('\n').replace(/\n+$/, all ? '$&' : '');
}
// The first sentences only, so the result cannot be given away before it is decided.
function opening(text) {
  let n = 0; for (const m of text.matchAll(END)) if (++n === LEAD_SENTENCES) { const t = text.slice(0, m.index + m[0].length); return { text: t + ((t.match(/"/g) || []).length % 2 ? '"' : ''), full: true }; }
  return { text, full: false };
}

// Is this a page of the story, told to "you", with nothing of the workings in it?
export const inVoice = t => /\byou(?:r|rs|rself)?\b/i.test(t.split(/(?<=[.!?])\s/).slice(0, 3).join(' ')) && !/[{}[\]]|===|\bleads? (?:back )?to the gap\b|\bways out:/i.test(t);
// Someone the story shows doing or saying something, by name, outside of speech.
export function acts(story, name) {
  const told = story.replace(/["“][^"”]*["”]/g, '""'), n = line(name, 40).replace(/^(the|a|an) /i, '').split(' ')[0].replace(/[^\p{L}'-]/gu, ''); if (n.length < 3) return false;
  return new RegExp(`\\b${n}(?: does not| doesn't)? (?:says?|asks?|whispers?|mutters?|calls?|looks?|turns?|lifts?|lets?|leans?|shakes?|nods?|steps?|stares?|smiles?|laughs?|wipes?|reaches|takes?|puts?|stops?|shrugs?|sighs?|snaps?|points?|grins?)\\b`, 'i').test(told);
}

/* Somebody the page shows by name, though nobody ever put them on record. A name is
   what acts, and is written with a capital in the middle of a sentence too. */
const NOBODY = /^(the|a|an|he|she|it|they|you|we|one|nobody|someone|somebody|everyone|anyone|nothing|something|another|neither|both|each|captain|king|queen|lord|lady|sir|god|night|day|north|south|east|west)$/i;
export function strangers(story, seen, known) {
  const told = String(story).replace(/["“][^"”]*["”]/g, ' "" '), all = `${seen}\n${story}`, have = new Set(known.flatMap(n => line(n, 80).toLowerCase().split(/[^\p{L}'-]+/u))), out = [];
  for (const m of told.matchAll(/(?<![\p{L}'-])(\p{Lu}\p{Ll}{2,})(?![\p{L}-])/gu)) {
    const n = m[1]; if (NOBODY.test(n) || have.has(n.toLowerCase()) || out.some(p => p.name === n) || !acts(story, n) || !new RegExp(`[\\p{Ll},;] ${n}(?![\\p{L}-])`, 'u').test(all)) continue;
    const line1 = (told.match(new RegExp(`[^.!?\\n]*\\b${n}\\b[^.!?\\n]*[.!?]`)) || [''])[0].replace(/""/g, '').replace(/\s+/g, ' ').trim();
    out.push({ name: n, core: `First seen like this: ${line(line1, 200)} What they want and fear has not been shown yet. Settle it, and keep to it.` });
  }
  return out.slice(0, 4);
}
// The hero means to be somewhere else, so it is worth asking where the page left them.
// "Send everyone out of the prison" moves them, not the hero.
/* "Send her away", "tell him to keep out until called": they stay gone until asked for. Names are often misspelled. */
const loose = s => String(s || '').toLowerCase().replace(/c(?=[ei])/g, 's').replace(/([a-z])\1+/g, '$1').replace(/[^a-z0-9'.!? ]+/g, ' ');
const callName = p => loose(String(p.name || '').replace(/^(?:(?:the|a|an|old|young|captain|corporal|sergeant|chancellor|envoy|king) )+/i, '').split(' ')[0]).replace(/[^a-z]/g, '');
export function sentAway(text, people) {
  const t = loose(text);
  return list(people).filter(p => { const n = callName(p); if (n.length < 3) return false;
    return new RegExp(`\\b(?:dismis\\w*|sho)\\s+${n}\\b|\\bsend\\s+${n}\\s+(?:away|of|out|home)\\b|\\b${n}\\b[^.!?]{0,40}?\\b(?:send (?:her|him) (?:away|of|out|home)|(?:kep|stay|wait) (?:out|outside|away))\\b|\\b(?:tel|ask|order)\\s+${n}\\b[^.!?]{0,20}?\\b(?:to leave|go away|go home|get out|leave us)\\b`).test(t); }).map(p => p.id);
}
export function calledBack(text, people) {
  const t = loose(text), gone = sentAway(text, people);
  return list(people).filter(p => { const n = callName(p); return !gone.includes(p.id) && n.length >= 3 && new RegExp(`\\b(?:cal|sumon|send for|fetch|bring|invite|find|se|visit|talk (?:to|with))\\s+(?:for\\s+|in\\s+)?${n}\\b`).test(t); }).map(p => p.id);
}
/* "Leave them all here", "go alone", "tell Ivo to stay": decided here, not left to the model. */
export function leavesBehind(text, people) {
  const plain = String(text || '').toLowerCase(), t = loose(text), kept = loose(plain.match(/\b(?:except|but|other than)\b[^.!?]*/)?.[0] || '');
  const all = /\bleave (?:them|every(?:one|body)|the others|the rest|the company|the men)(?: all\b|\b[^.!?]{0,20}?\b(?:here|behind|there|practi\w+|to (?:practi\w+|train|work|rest|guard))\b)|\b(?:go|fly|walk|ride|head)\b[^.!?]{0,30}?\b(?:alone|by myself|on my own)\b|\b(?:every(?:one|body)(?: else)?|you all|all of you) (?:stays?|waits?|remains?)\b|\btell (?:them|every(?:one|body)|the others|the rest)(?: all)? to (?:stay|wait|remain)\b/.test(plain);
  return list(people).filter(p => { const n = callName(p); if (n.length < 3) return all; const named = new RegExp(`\\b${n}\\b`);
    if (all) return !named.test(kept);
    return new RegExp(`\\bleav\\w*\\b[^.!?]{0,30}?\\b${n}\\b[^.!?]{0,30}?\\b(?:here|behind|there)\\b|\\b(?:tel|ask|order)\\b[^.!?]{0,30}?\\b${n}\\b[^.!?]{0,30}?\\bto (?:stay|wait|remain)\\b|\\b${n}\\b[^.!?]{0,12}?\\b(?:stays?|waits?) (?:here|behind)\\b`).test(t); }).map(p => p.id);
}
// Nobody takes up with the hero unless the hero's own words make room for it.
export const invites = text => /\b(?:come|coming|join\w*|follow\w*|with (?:me|us)|bring|take|lead|hire|recruit\w*|enlist|invit\w*|welcome|swear|oath|company|companions?|yes|agreed?|fine|sure|ok(?:ay)?|let'?s|we|us|together|free|unlock|release|rescue|save|help)\b/i.test(text || '');
export const sendsOthers = text => (/^\s*(?:(?:i|then|now|and)\s+)?(?:release|free|unlock|send|let|evacuate|dismiss|usher|shoo)\b/i.test(text || '') || /^\s*(?:(?:i|then|now|and)\s+)?(?:tell|ask|order|command|instruct)\b(?!\s+(?:every(?:one|body)|us|all of us|the (?:group|party|company))\b)[^.!?]{1,60}?\bto\s+(?:(?:each|all|both)\s+)?(?:fly|go|ride|find|fetch|bring|gather|recruit|scout|carry|run|head|travel|search)\b(?!\s+(?:me|us)\b)/i.test(text || '')) && !/\b(?:let['’]?s|follow|with (?:them|me|us)|lead(?:ing)? (?:us|them|everyone|the way)|(?:i|we)(?:['’]ll| will)? (?:go|leave|walk|ride|fly|head|get)|(?:and|then) (?:i |we )?(?:go|leave|walk|ride|fly|head|lead|take|run|return))\b/i.test(text || '');
export const setsOut = text => /\b(go(ing)?|fly(ing)?|flight|soar|glide|catapult|launch|land(?!\s+of)|ride|walk|head|travel|lead|follow|run|climb|sail|row|march|leave|return|set (off|out)|gallop|sneak|cross|journey|hike|enter|escape|swim|dive|jump|crawl|duck|squeeze|slip|rush|dash|charge|flee|get|continue|move on|visit|take (us|them|me|everyone)|mount)\b/i.test(text || '');

// "The merchant's yard" is not the yard of the fort. Returns whose it is, if the place picked belongs to somebody else.
// Their first sentence says what they are; later ones may tell whom they deal with.
// folk: { name, core, at }. place: { id, names }. Only an owner the story knows counts.
const OWNED = /\b([a-z]{3,}?)['’]?s['’]?\s+(yard|house|store|storehouse|shop|mill|barn|farm|hut|stall|warehouse|office|cellar|camp|forge|smithy|tavern|home|cottage|stables?|shed|tent|tower|castle|manor)\b/i;
export function notTheirs(text, place, folk) {
  const m = OWNED.exec(text || ''); if (!m) return ''; const who = m[1].toLowerCase(), names = place.names.join(' ').toLowerCase(), has = (t, w) => new RegExp(`\\b${w}`, 'i').test(t);
  if (has(names, who)) return ''; const them = folk.filter(p => has(`${p.name} ${line(p.core, 300).split(/[.!?]/)[0]}`, who)); if (!them.length || them.some(p => p.at === place.id || line(p.name, 40).toLowerCase().split(' ').some(w => w.length > 3 && w !== who && has(names, w)))) return '';
  const up = t => t[0].toUpperCase() + t.slice(1).toLowerCase(); return `The ${up(who)}'s ${up(m[2])}`;
}
// "Go back to the riverbank below the thicket" names a place they know. places: { id, name }.
// What stays of a place when the hero comes back: the walls, not the fire that burned or the man who shouted.
const PASSING = /\b(smoke|smoking|fire|flames?|burn\w*|scorched|shout\w*|voices?|run(?:s|ning)?|man|woman|men|women|boy|girl|child(?:ren)?|soldiers?|guards?|riders?|someone|somebody|blood|still|just now|bark\w*|scream\w*|loud)\b/i;
export const lasting = look => (String(look || '').match(SENTENCE) || []).map(s => s.trim()).filter(s => !PASSING.test(s)).join(' ');
const flat = t => ` ${String(t || '').toLowerCase().replace(/[’']/g, '').replace(/[^\p{L}\d]+/gu, ' ').trim()} `, flatName = t => flat(t).replace(/^ (?:the|a|an) /, ' ');
export function placeNamed(text, places) {
  const t = flat(text); if (!setsOut(text)) return null;
  return places.filter(p => flatName(p.name).trim().includes(' ') && t.includes(flatName(p.name))).sort((a, b) => b.name.length - a.name.length)[0] || null;
}
/* "Burst into the room", "hurry inside": deeper into where they are, not off to somewhere they left. */
export function staysInside(text, names) {
  const t = String(text || '').toLowerCase();
  if (!/\b(?:burst|rush|step|go|run|walk|head|hurry|climb|charge|duck|slip|peek|look)\w*\s+(?:in(?:to)?\b|inside\b|up to the top\b|to the top\b)/.test(t) || /\b(?:back|return|leave|leaving|out|fly|ride)\b/.test(t)) return false;
  return !names.join(' ').toLowerCase().split(/[^a-z]+/).some(w => w.length > 3 && !['room', 'hall', 'house', 'door', 'stair', 'stairs', 'the', 'with', 'from'].includes(w) && new RegExp(`\\b${w}\\b`).test(t));
}
/* "Pass out the swords to everyone": each one gets their own, decided here so none go missing. */
const GIVEN = 'gem|sword|shield|ring|cloak|dagger|knife|knive|bow|helmet|staff|stave|armor';
export function handOut(w, text, people) {
  const s = String(text || '').split(/[.!?]+/).find(x => new RegExp(`^\\s*(?:(?:i|then|now|and)\\s+)?(?:pass(?:es)? out|hand(?:s)? out|distribute|give|hand|equip)\\b.*\\b(?:${GIVEN})s?\\b`, 'i').test(x));
  if (!s) return [];
  const t = s.toLowerCase(), noun = new RegExp(`\\b(${GIVEN})(s?)\\b`).exec(t), what = noun[1] === 'knive' ? 'knife' : noun[1] === 'stave' ? 'staff' : noun[1];
  if (!noun[2] && !/\b(?:each|every\w*)\b/.test(t) && !new RegExp(`\\ban? (?:\\w+[ -]){0,3}${what}\\b`).test(t)) return [];
  const [head, tail = ''] = t.split(/\b(?:but|except|other than)\b/), is = (p, x) => new RegExp(`\\b${firstName(p.name).toLowerCase().replace(/[^\p{L}'-]/gu, '')}\\b`, 'u').test(x);
  const named = people.filter(p => is(p, head)), all = /\b(?:everyone|everybody|each|all|them|the (?:men|company|others|riders|rest)|my (?:friends|company|men))\b/.test(head);
  const has = l => list(l).some(x => what === 'gem' ? x.joules > 0 || x.cap > 0 : new RegExp(`\\b${what}\\b`, 'i').test(x.name));
  const to = (named.length ? named : all || /^\s*(?:\w+\s+)?(?:pass(?:es)? out|hand(?:s)? out|distribute)\b/.test(t) ? people : []).filter(p => !p.count && awake(p) && !is(p, tail) && !has(p.holds));
  if (!to.length) return [];
  // They must come from somewhere: gems the hero carries, or a bundle that somebody here holds.
  let thing;
  if (what === 'gem') { if (!list(w.gems).length) return []; thing = () => ({ name: 'a small gem', mass: 0.05, joules: 200, held: 0, height: 0, speed: 0, fragile: 6 }); }
  else {
    const boxes = [w.items, ...people.map(p => p.holds || [])], many = new RegExp(`\\b${what === 'knife' ? 'knives' : what === 'staff' ? '(?:staffs|staves)' : what + 's'}\\b`, 'i');
    let bundle, box; for (const b of boxes) { bundle = list(b).find(x => many.test(x.name)); if (bundle) { box = b; break; } }
    if (!bundle) return [];
    const one = bundle.name.replace(/^(?:the|a|an|some|\d+|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\s+/i, '').replace(many, what), mass = Math.max(0.1, Math.round(10 * (bundle.mass || 12) / (to.length + 1)) / 10);
    thing = () => ({ name: `${/^[aeiou]/i.test(one) ? 'an' : 'a'} ${one}`, mass, height: 0, speed: 0 });
    box.splice(box.indexOf(bundle), 1); if (!has(w.items)) w.items.push(thing());
  }
  for (const p of to) (p.holds ||= []).push(thing());
  return to.map(p => `${p.name} has ${what === 'gem' ? 'a gem' : what === 'armor' ? 'armor' : `a ${what}`} now.`);
}
/* "Tell them all to go out and do good": they leave on the errand until the hero waits for them or calls. */
export const sendsOut = text => /^\s*(?:(?:i|then|now|and)\s+)?(?:instruct|tell|order|command|send|ask|charge)\s+(?:all\s+)?(?:(?:of|the|my|these)\s+)*(?:\d+\s+|eleven\s+|twelve\s+)?(?:them|everyone|everybody|all|companions|company|men|others)(?:\s+\d+)?(?:\s+companions)?\s+(?:to\s+(?:go\s+(?:out|forth|off)|range|spread out)|out\b|forth\b|off\b)/i.test(text || '');
export const awaitsThem = text => /\bwait\w*\b[^.!?]{0,30}?\b(?:them|companions|company|report|return|24 hours|a day|tomorrow)\b|\b(?:the next day|a day later|24 hours later|next evening)\b|\b(?:companions|company)\b[^.!?]{0,20}?\b(?:return|report|come back)/i.test(text || '');
export const onlyGoing = (text, name) => flat(text).replace(flatName(name), ' ').split(' ').filter(Boolean).every(w => /^(i|we|go|going|back|to|the|ride|walk|head|return|travel|with|everyone|now|then|let|us|lets)$/.test(w));
// The hero uses mathemagics as a deed, and does not merely talk about it.
export const castsIt = t => /\b(?:with|use|using|by|through)\s+(?:my\s+|some\s+|a\s+(?:little\s+)?)?(?:mathe)?magics?\b|\bcast\b/i.test(t || '') && !/\b(say|tell|ask|threaten|warn|explain|teach|describe|show|will|would|could|can|if)\b|\?/i.test(t || '');

// Do these words mean that very way? Hauling on a rope beside a road is not taking the road.
export const meansToGo = (text, x, nameOf = () => '') => { const said = new Set(tokens(text)); return /\b(through|out|past|away|escape|leave|up|down|into|inside|across|over|cross|enter)\b/i.test(text) && ([...tokens(x.name), ...tokens(nameOf(x.id))].some(w => said.has(w)) || /\b(through|out|away|escape|leave|past)\b/i.test(text)); };

/* Which way did they mean? Going on never means going back where they just came from,
   unless they say so. exits: from the map. picked: what the storyteller chose. */
const TURNING = /\b(back|return|retrace|turn around|up (?:the|to|through|into|out)|climb(?: back)? (?:up|out)|re-?enter)\b/i;
const tokens = t => line(t, 300).toLowerCase().replace(/hobbs/g, 'hobb').match(/[a-z]{4,}/g)?.filter(w => !/^(with|from|that|this|into|towards?|above|below|through|continue|going|keep|walk|them|then|there|here|just|mean|came|come|past|end|and)$/.test(w)) || [];
export function wayMeant(text, exits, picked, from, nameOf = () => '', been = []) {
  if (!picked || !from || picked.id !== from || exits.length < 2) return picked;
  const said = new Set(tokens(text)), fits = x => { const n = new Set([...tokens(x.name), ...tokens(nameOf(x.id))]); return [...n].filter(w => said.has(w)).length; };
  if (TURNING.test(text) || tokens(nameOf(from)).some(w => said.has(w) )) return picked;
  const ahead = exits.filter(x => x !== picked).sort((a, b) => been.includes(a.id) - been.includes(b.id)), best = ahead.map(x => [fits(x), x]).sort((a, b) => b[0] - a[0])[0], rival = fits(picked);
  // Nothing else is named and the way back is: they mean what they said.
  if (best[0] < rival) return picked; if (best[0] > 0) return best[1];
  return ahead.find(x => !x.blocked && !been.includes(x.id)) || ahead[0];
}

/* The start of a page sometimes says over again what the reader has just read. Those sentences go. */
const plain = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const SENTENCE = /[^.!?…]+[.!?…]+["”’'*)]*/g, wordsIn = s => plain(s).split(' ').filter(Boolean);
// The same sentence, or nearly: a word or two changed, or a few left out.
function nearly(a, b) {
  if (a.join(' ') === b.join(' ')) return a.join(' ').length > 12; const n = Math.min(a.length, b.length); if (n < 6 || n / Math.max(a.length, b.length) < 0.6) return false;
  const left = new Map(); for (const w of b) left.set(w, (left.get(w) || 0) + 1); let same = 0; for (const w of a) if (left.get(w) > 0) { same++; left.set(w, left.get(w) - 1); } return same / n >= 0.85;
}
// said: the last page, or the last few. Repeated sentences at the start go, and so does any later paragraph that is mostly repeats.
export function unrepeat(said) {
  const known = [].concat(said || []).flatMap(p => String(p || '').match(SENTENCE) || []).map(wordsIn).filter(w => w.length), again = s => { const w = wordsIn(s); return known.some(k => nearly(w, k)); }; let hold = '', open = !known.length;
  const stale = p => { const all = p.match(SENTENCE) || []; if (!all.length) return false; const len = x => x.reduce((n, s) => n + s.length, 0); return len(all.filter(again)) / len(all) >= 0.6; };
  const cut = all => {
    if (!open) { for (;;) { const m = /^\s*[^.!?…]+[.!?…]+["”’'*)]*(?=\s|$)/.exec(hold); if (!m || (!all && m[0].length === hold.length)) break; if (!again(m[0])) { open = true; break; } hold = hold.slice(m[0].length); } if (all && hold.trim()) open = true; if (!open) return ''; hold = hold.replace(/^\s+/, ''); }
    let out = ''; for (;;) { const at = hold.indexOf('\n\n'); if (at < 0) break; const p = hold.slice(0, at + 2); hold = hold.slice(at + 2); if (!stale(p)) out += p; }
    if (all) { if (hold.trim() && !stale(hold)) out += hold; hold = ''; } return out;
  };
  return { feed: s => { if (!known.length) return s; hold += s; return cut(false); }, rest: () => known.length ? cut(true) : '' };
}
export const withoutRepeats = (said, story) => { const u = unrepeat(said); return (u.feed(story) + u.rest()).trim() || story; };

// Only the game breaks a gem. A page that says one broke, when the rules did not, loses that sentence.
const BROKE = /\b(?:snap(?:s|ped)?|crack(?:s|ed)?|shatter(?:s|ed)?|burst(?:s|ing)?|splits?|splinter(?:s|ed)?|break(?:s|ing)?|broken?|explod(?:es?|ed)|crumbl(?:es?|ed)|fractur(?:es?|ed))\b/i;
const SAID = /["“”]|\b(?:if|can|could|would|might|may|will|not|never|his|her|their)\b/i;
export function gemsWhole(text) {
  return text.replace(/[^.!?…\n]+(?:[.!?…]+["”’'*)]*)?/g, s => /\bgems?\b/i.test(s) && BROKE.test(s) && !SAID.test(s) ? '' : s).replace(/[ \t]{2,}/g, ' ').replace(/\n[ \t]+/g, '\n');
}

export function reader(wantVerdict = true, gemMayBreak = false) {
  let full = false, buf = '', sent = 0, start = -1, verdict = null;
  const clean = s => s.replace(/^[\s`]*(?:json\b)?[\s`]*/, '');
  // The story ends where the notes begin.
  const split = () => { const body = buf.slice(start), lead = body.length - clean(body).length, m = NOTES.exec(body.slice(lead)); return { story: m ? body.slice(lead, lead + m.index) : body.slice(lead), notes: m ? body.slice(lead + m.index) : null }; };
  const self = {
    get verdict() { return verdict; },
    get enough() { return full; },     // nothing more is wanted from the AI
    feed(chunk) {                      // returns the new story text, if any
      buf += chunk;
      if (start < 0) {
        // A leading JSON object is the verdict. When none was wanted it is skipped.
        if (/^[\s`]*(?:j(?:s(?:on?)?)?)?[\s`]*$/.test(buf)) return '';
        if (!/^[\s`]*(?:json)?[\s`]*\{/.test(buf)) start = 0;
        else { const b = balanced(buf); if (!b) return ''; if (wantVerdict) { try { verdict = JSON.parse(buf.slice(b.from, b.to)); } catch { verdict = { kind: 'free' }; } } start = b.to; }
      }
      return self.take(false);
    },
    take(all) {
      const { story: raw, notes } = split(); let story = tidyStory(raw, all || notes !== null).replace(/^\s+/, '');
      if (!gemMayBreak) {      // a sentence is judged whole, so it is shown whole
        if (!all && notes === null) { let end = story.lastIndexOf('\n') + 1; for (const m of story.matchAll(END)) if (m.index + m[0].length < story.length) end = Math.max(end, m.index + m[0].length); story = story.slice(0, end); }
        story = gemsWhole(story);
      }
      if (LEAD.has(verdict?.kind)) { const o = opening(story); story = o.text; full = o.full; }
      const out = story.slice(sent); sent = Math.max(sent, story.length); return out;
    },
    finish() {
      if (start < 0) start = buf.includes('{') ? buf.length : 0;      // half a verdict is not a story
      const rest = self.take(true), { story: raw, notes } = split();
      let story = tidyStory(raw, true).trim(); if (!gemMayBreak) story = gemsWhole(story).trim();
      if (LEAD.has(verdict?.kind)) story = opening(story).text;
      return { rest, verdict: verdict || { kind: 'free' }, story, changes: (notes && parse(notes)) || {} };
    },
  };
  return self;
}

/* ── Money ──────────────────────────────────────────────────── */
// Claude Haiku 5.5, dollars per million tokens, checked 2026-12-24.
export const PRICE = { input: 0.10, output: 0.50, write: 0.125, read: 0.01 };     // the storyteller (Haiku), dollars a million tokens
export const PRICES = { 'claude-sonnet-5-6': { input: 2, output: 10, write: 4, read: 0.10 } };      // the director, who keeps its cache an hour
export const costOf = (u, model, p = PRICES[model] || PRICE) => ((u.input_tokens || 0) * p.input + (u.output_tokens || 0) * p.output + (u.cache_creation_input_tokens || 0) * p.write + (u.cache_read_input_tokens || 0) * p.read) / 1e6;

// Readers who spell by ear: "50 jews", "20k jools" and "fifty jelws" are joules. A number of jewels stays jewels.
const COUNT = '(?:\\d[\\d,.]*\\s*(?:k|thousand|million|billion|trillion)?|(?:ten|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|billion|trillion|many|more))';
const JOULE = new RegExp(`(\\b${COUNT}\\s*)(?:jou?w?e?l(?!ly)[eszw]*|jool[esz]*|joo?les?|jule?s?|jull?s|jewl[esz]*|jelw[esz]*|jew[sz]|jouels?|jolues?|juols?|joul[a-z]{0,3})\\b`, 'gi');
export const spelled = t => String(t || '').replace(JOULE, (all, n) => /jewels?$/i.test(all) ? all : `${n}joules`);

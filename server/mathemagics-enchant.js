// Enchanting: equations layered into gear. Paid for once, in a little energy. It lasts.
const line = (s, n) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const WEAPON = /\b(sword|knife|blade|dagger|bow|axe|spear|arrows?)\b/i, ASKS = /\b(?:enchant\w*|imbue\w*)\b/i;
const ORDER = [null, { name: 'a plain equation' }, { name: 'a squared equation', power: '²' }, { name: 'a cubed equation', power: '³' }];
export const orderOf = text => /\bcub(?:ed|ic)\b|third order/i.test(text) ? 3 : /\bquadratic\b|\bsquared?\b|second order|higher order/i.test(text) ? 2 : 1;

/* What the words ask to enchant: null if they ask for nothing of the kind. */
export function enchantOf(w, text) {
  if (!ASKS.test(text)) return null;
  const t = text.toLowerCase(), gems = w.gems || [], last = w.lastEnch, again = /\b(it|that|again|same|another|once more)\b/.test(t);
  // "Again" with no order named means the same kind of equation as before.
  const order = again && last && orderOf(t) === 1 && !/\b(plain|linear|simple|first order)\b/.test(t) ? last.order : orderOf(t);
  const named = list => list.find(x => t.includes(x.name.toLowerCase().replace(/^(a|an|the) /, '')));
  if (/\b(gems?|gemstones?|jewels?|stone)\b/.test(t) && gems.length) {
    const by = gems.slice().sort((a, b) => a.cap - b.cap);
    return { gem: true, order, thing: named(gems) || (/\b(largest|biggest)\b/.test(t) ? by.at(-1) : /\b(smallest)\b/.test(t) ? by[0] : gems.find(g => g.id === w.lastGem) || by[0]) };
  }
  const items = w.items || [], word = (t.match(/\b(sword|knife|blade|dagger|bow|axe|spear|coat|armou?r|shield|boots|cloak|helmet|ring|rope)\b/) || [])[1];
  const thing = named(items) || (word && items.find(i => i.name.toLowerCase().includes(word === 'blade' ? 'sword' : word.startsWith('arm') ? 'coat' : word)));
  if (thing) return { order, thing };
  // "Enchant it again" means the thing worked on last.
  const gem = again && last && gems.find(g => g.id === last.id), item = again && last && items.find(i => i.id === last.id);
  return gem ? { gem: true, order, thing: gem } : item ? { order, thing: item } : /\b(?:enchant|imbue)\b/.test(t) ? { missing: true } : null;
}

/* Three equations of the chosen order. The answer is always a whole number. */
export function enchantSteps(order, thing, rand = Math.random) {
  const int = (a, b) => a + Math.floor(rand() * (b - a + 1)), used = new Set();
  return [0, 1, 2].map(() => {
    let x, a, b; do { x = order === 1 ? int(2, 12) : order === 2 ? int(2, 9) : int(2, 5); a = order === 1 ? int(2, 9) : int(2, 4); b = int(1, 20); } while (used.has(x)); used.add(x);
    const p = ORDER[order].power || '', c = a * x ** order + b;
    return { facts: [`You are writing ${ORDER[order].name} into ${thing}`], eq: `${a}x${p} + ${b} = ${c}`, say: 'Solve it, and the line holds.', ask: 'What is x?', unit: '', answer: x, found: `x was ${x}`,
      hint: order === 1 ? `Take ${b} from both sides, then divide by ${a}.` : `Take ${b} from both sides, divide by ${a}, then find the ${order === 2 ? 'square' : 'cube'} root.` };
  });
}

export const COST = order => order * 10;
export const armorOf = w => (w.items || []).reduce((n, i) => n + (i.armor || 0), 0);
// Armor never stops growing, and never quite turns aside everything.
export const turned = armor => armor / (armor + 20);
export const softened = (w, hurt) => Math.round(hurt * (1 - turned(armorOf(w))));

/* The third equation is solved. Returns what to tell. */
export function finish(w, job) {
  const thing = (job.gem ? w.gems : w.items).find(x => x.id === job.id); if (!thing) return { story: 'The thing you were working on is no longer in your hands, and the lines fade.', news: [] };
  const o = job.order; thing.ench = (thing.ench || 0) + (job.n || 1); w.lastEnch = { id: thing.id, order: o }; if (job.gem) w.lastGem = thing.id;
  if (job.gem) {
    if (job.n > 1) { const was = thing.cap; thing.cap = Math.max(was, job.to); return { story: `Line after line settles into ${line(thing.name, 40)}, ${job.n} of them, each finding more room than the one before. When the last one holds, the stone looks no different, and it is vast inside.`, news: [`${thing.name} grew through ${job.n} lines: from ${was.toLocaleString('en-US')} to ${thing.cap.toLocaleString('en-US')} joules.`] }; }
    // Compound interest: a share of what it holds now, so each one adds more than the last. No ceiling.
    const was = thing.cap, gained = Math.max(10, Math.round(was * o / 10)), cap = was + gained; thing.cap = cap;
    return { story: `The last line settles into ${line(thing.name, 40)} and stays there. The stone looks no different, but there is more room inside it than there was.`, news: [`${thing.name} grew by ${10 * o}%: ${was} + ${gained} = ${cap} joules.`] };
  }
  if (WEAPON.test(thing.name)) {
    thing.weapon = (thing.weapon || 0) + o;
    return { story: `The last line runs the length of ${line(thing.name, 40)} and sinks in. The edge catches the light differently now.`, news: [`${thing.name} now hits harder by ${thing.weapon}.`] };
  }
  thing.armor = (thing.armor || 0) + o;
  return { story: `The last line soaks into ${line(thing.name, 40)}. It weighs the same and sits the same, and it will turn a blow it would not have turned before.`, news: [`${thing.name} now takes ${Math.round(turned(thing.armor) * 100)}% off the harm done to you.`] };
}

/* Takes the energy from the gems, or a little from the heart. False if neither can bear it. */
export function pay(w, order, except, n = 1) {
  let left = COST(order) * n; const gems = (w.gems || []).filter(g => g.id !== except && g.held > 0).sort((a, b) => a.held - b.held);
  const have = gems.reduce((n, g) => n + g.held, 0) + (w.gems || []).filter(g => g.id === except).reduce((n, g) => n + g.held, 0);
  if (have >= left) { for (const g of gems.concat((w.gems || []).filter(g => g.id === except && g.held > 0))) { const n = Math.min(left, g.held); g.held = Math.round((g.held - n) * 10) / 10; left = Math.round((left - n) * 10) / 10; if (!left) break; } return 'gems'; }
  if ((w.strain || 0) + left <= 24) { w.strain = (w.strain || 0) + left; return 'heart'; }
  return false;
}

/* Finding, marking and fixing misspelled words. Pure functions. */

const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// A whole-word match that also works next to apostrophes and accents.
export const wordRe = (w, flags = 'g') =>
  new RegExp(`(?<![\\p{L}\\p{N}'’])${escapeRe(w)}(?![\\p{L}\\p{N}]|['’]\\p{L})`, flags + 'u');

// Could this be a name the reader did not know? Names are capitalized every
// time. A capital that only starts a sentence does not count when the reader
// saw an ordinary word there, or "Definately" could be waved through.
export const couldBeName = (text, wrong, correct) => {
  const seen = [...text.matchAll(wordRe(wrong, 'gi'))];
  if (!seen.length || !seen.every(m => /^\p{Lu}/u.test(m[0]))) return false;
  if (/^\p{Lu}/u.test(correct)) return true;
  return seen.some(m => !/(^|[.!?\n]["'”’)]*\s*["'“‘(]*)$/u.test(text.slice(0, m.index)));
};

export const appears = (text, w) => wordRe(w).test(text);

export function sameSpelling(attempt, correct) {
  const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
  return n(attempt) === n(correct);
}

// Swaps every copy of the word, keeping a capital where there was one.
export function replaceWord(text, wrong, correct) {
  return text.replace(wordRe(wrong, 'gi'), m =>
    /^\p{Lu}/u.test(m) ? correct.charAt(0).toUpperCase() + correct.slice(1) : correct);
}

export function hintFor(correct) {
  const show = Math.max(1, Math.ceil(correct.replace(/[^\p{L}]/gu, '').length / 2));
  let seen = 0;
  return [...correct].map(c => (/\p{L}/u.test(c) ? (seen++ < show ? c : '_') : c)).join(' ');
}

/* Turns the grader's list into the list the kid works through. Drops
   anything that is not really in the text, is not really a change, or
   was already settled in an earlier pass. */
export function cleanMisspellings(raw, text, settled = []) {
  const done = new Set(settled.flatMap(w => [w.wrong, w.correct]).map(s => String(s).toLowerCase()));
  const out = []; const seen = new Set();
  for (const m of Array.isArray(raw) ? raw : []) {
    const wrong = String(m?.wrong || '').trim(), correct = String(m?.correct || '').trim();
    const k = wrong.toLowerCase();
    if (!wrong || !correct || wrong.length > 40 || correct.length > 60) continue;
    if (wrong === correct || (k === correct.toLowerCase())) continue;
    if (seen.has(k) || done.has(k) || !wordRe(wrong, 'gi').test(text)) continue;
    seen.add(k);
    out.push({ wrong, correct, sentence: String(m.sentence || '').trim().slice(0, 200), status: 'open', tries: 0, nameable: couldBeName(text, wrong, correct) });
  }
  return out.slice(0, 40);
}

// Words the kid already fixed by typing in the essay itself.
export function settleEdited(words, text) {
  for (const w of words) if (w.status === 'open' && !wordRe(w.wrong, 'gi').test(text)) w.status = 'fixed';
  return words;
}

// What the browser is allowed to see: never the answer, until it is earned.
export const publicWords = words => words.map((w, i) => ({
  i, wrong: w.wrong, status: w.status, tries: w.tries,
  can_be_name: !!w.nameable,
  hint: w.status === 'open' && w.tries >= 2 ? hintFor(w.correct) : null,
  say: w.status === 'open' && w.tries >= 2 ? w.correct : null,
  answer: w.status === 'open' && w.tries >= 4 ? w.correct : null,
}));

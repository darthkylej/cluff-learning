/* Which words come up, and when they come back. Pure functions. */

const DAY_MS = 86400000;

// Days until a word returns, by how well it is known.
const REVIEW_DAYS = { 1: 1, 2: 2, 3: 4, 4: 7, 5: 14, 6: 25, 7: 40, 8: 60, 9: 90, 10: 120 };

export function reviewDate(outcome, score, now) {
  const days = outcome === 'right' ? (REVIEW_DAYS[score] || 0.5) : 0;
  return new Date(now + days * DAY_MS).toISOString();
}

// The next level opens once most of the one before it is solid.
export function openLevel(rows) {
  const known = lvl => {
    const set = rows.filter(r => Number(r.level) === lvl);
    return set.length ? set.filter(r => Number(r.score || 0) >= 3).length / set.length : 1;
  };
  if (known(1) < 0.85) return 1;
  return known(2) < 0.70 ? 2 : 3;
}

function shuffled(a, rnd) {
  const out = a.slice();
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/* A round mixes the kid's own essay words, words they missed, new
   words at their level, and a few old friends so it is never all hard. */
export function pickRound(rows, n, now, rnd) {
  const level = openLevel(rows);
  const picked = new Map();
  const take = (list, max) => {
    for (const r of list) {
      if (max <= 0 || picked.size >= n) break;
      if (!picked.has(r.id)) { picked.set(r.id, r); max--; }
    }
  };
  const score = r => Number(r.score || 0);
  const due = r => !r.next_review_at || new Date(r.next_review_at).getTime() <= now;
  const inReach = rows.filter(r => r.personal || Number(r.level) <= level);

  take(shuffled(inReach.filter(r => r.personal && score(r) < 5 && due(r)), rnd), Math.ceil(n / 3));
  take(shuffled(inReach.filter(r => r.tried && score(r) < 1 && due(r)), rnd).sort((a, b) => score(a) - score(b)), Math.ceil(n * 5 / 12));
  const reviews = shuffled(inReach.filter(r => r.tried && score(r) >= 1 && r.next_review_at && due(r)), rnd);
  take(reviews, Math.ceil(n / 4));
  // New words, hardest open level first, leaving two seats for easy ones.
  take(shuffled(inReach.filter(r => !r.tried), rnd).sort((a, b) => Number(b.level) - Number(a.level)), n - picked.size - 2);
  // Words from before reviews were scheduled, weakest first.
  take(shuffled(inReach.filter(r => r.tried && !r.next_review_at), rnd).sort((a, b) => score(a) - score(b)), n);
  take(reviews, n);
  take(shuffled(inReach.filter(r => !r.tried), rnd), n);
  take(shuffled(inReach, rnd).sort((a, b) => new Date(a.next_review_at || 0) - new Date(b.next_review_at || 0)), n);
  return shuffled([...picked.values()], rnd);
}

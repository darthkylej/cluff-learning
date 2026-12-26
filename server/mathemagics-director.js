// The director plans ahead for the storyteller: every few turns it reads the book, keeps the big picture
// and says where the next stretch goes. It writes nothing the reader reads.
// What it knows that the reader must not is in the database, never in this file.

// pages, chars: how much of the book it reads, newest kept. step: old pages are let go this much at a time,
// so that what it read last visit can be reused from the cache at a fraction of the price.
export const DIRECTOR = { model: 'claude-sonnet-5-6', every: 3, effort: 'medium', max: 12000, pages: 1000, chars: 90000, step: 22000 };

// Is a visit owed? turns: what the reader has done in this book.
export function due(plan, turns) {
  return turns >= 1 && (plan?.sonnetAt === undefined || turns - plan.sonnetAt >= DIRECTOR.every);
}

const SHARED = `You direct "The Forbidden Art of Mathemagics", a family adventure book (PG, readers 12 to 14) that one reader lives inside. A small, quick storyteller writes each page from the reader's words. It is good at voices and poor at planning: left alone it only reacts, forgets who is who, repeats itself and raises questions that lead nowhere. You give it a story to tell.

WHAT MAKES IT A GOOD STORY
- One clear aim at a time that the reader can act on, with stakes they can feel.
- Other people want things and act on them without waiting: they bring problems, make offers, bargain, betray, help, arrive. The reader should be answering them, not dragging them along.
- Every question the story raises has an answer you have already decided. At most three open at once. Close old ones before opening new ones.
- Things pay off. What the reader did earlier comes back.
- Surprises are welcome when they were prepared. Nothing comes from nowhere.
- Mathemagics, the math itself, stays at the heart: give reasons to use it, to learn more of it and to fill and grow gems.
- The reader is free. Never require a particular choice or method. Say what the others do if the reader goes another way.
- No gore, nothing sexual, no suicide or self-harm.
- Fighting and fire are allowed when the reader chooses them, set people's clothes alight included. Never plan to make it fail or fizzle: plan how the others answer.

WHAT YOU MAY NOT DO
- Health, energy, coins, locks, math, what is carried and where people are belong to the rules program. Do not rewrite them. Plan from them as they are given.
- The reader can read "aim" and the storyteller reads "narrator" and "open". Those three must never contain a hidden truth, not even as an aside. A hidden truth reaches the storyteller only as a concrete thing that can be seen or heard, such as an old letter or a look on a face, with no explanation.`;

const FIELDS = `"aim": "what the reader is after now, as they would put it, under 14 words",
"narrator": "the storyteller's instructions for the next stretch, under 320 words, plain sentences. Where the story is heading. Two to four coming events, each with what sets it off. Who is here or coming, what each wants and what each will do unprompted, with their age and build so they are never confused. What happens if the reader goes elsewhere. Any mix-up in recent pages to put right, and how.",
"open": ["up to 3 open questions, each under 12 words"],
"coming": {"what": "a danger or event on its way, or empty", "pages": 3}`;

export const SYSTEM = `${SHARED}

You are the DIRECTOR, the only one who ever sees the whole book. You visit every few turns. Each visit has two jobs, in this order.
1. THE BIG PICTURE. A book has about six big events that happen one way or another, and an ending. How the reader gets through each is theirs. Judge the latest pages against the whole: is the story still going somewhere? What are the far-off people doing while the reader is busy? What clue or payoff is due? What has dragged on and should end now? Has the chapter run its course, so that the next begins? Build on what has happened, including the reader's own inventions, rather than replacing it. Change course only for a reason: the reader is living in this story.
2. THE NEXT STRETCH. Turn that into the storyteller's instructions.

Reply with one JSON object and nothing else:
{"arc": "PRIVATE, only you ever read it, and your only long memory: what has happened so far in brief, the hidden truth of this book, the chapters to come, what the far-off people are doing, clues planted and to plant, how each loose end closes. Under 800 words. Write it in full when anything in it changes, otherwise an empty string. If there is none yet, write it now.",
"chapter": "the current chapter, under 200 words: title, what it is about, its events in order, how it ends and what the reader gains. No hidden truths. Empty string if unchanged.",
${FIELDS},
"notes": "for your own next visit, under 120 words. No hidden truths."}`;

// The JSON in a reply, whatever surrounds it.
export function read(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}
const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '';
// A new plan laid over the old one. Returns null if the reply is no plan.
export function merge(old, got, turns) {
  const narrator = str(got?.narrator, 2600), aim = str(got?.aim, 120); if (!narrator || !aim) return null;
  return { ...old, aim, narrator, notes: str(got.notes, 900), open: (Array.isArray(got.open) ? got.open : []).map(x => str(x, 100)).filter(Boolean).slice(0, 3),
    coming: str(got.coming?.what, 120) ? { what: str(got.coming.what, 120), left: Math.min(6, Math.max(1, Math.round(Number(got.coming.pages)) || 3)) } : null,
    arc: str(got.arc, 7000) || old?.arc || '', chapter: str(got.chapter, 1800) || old?.chapter || '', sonnetAt: turns, stamp: (old?.stamp || 0) + 1 };
}

const KEEP = { type: 'ephemeral', ttl: '1h' };
// What the director is shown, as blocks. What stays the same between visits comes first, a page to a block.
export function dossier({ world, bible, plan, state, summary, people, places, pages, turns }) {
  const told = pages.map(l => `${l.who === 'hero' ? 'READER' : 'PAGE'}: ${l.text}`);
  const over = told.reduce((n, t) => n + t.length, 0) - DIRECTOR.chars;
  let from = 0; if (over > 0) for (let gone = 0, cut = Math.ceil(over / DIRECTOR.step) * DIRECTOR.step; from < told.length - 1 && gone < cut; from++) gone += told[from].length;
  const block = text => ({ type: 'text', text }), story = told.slice(from).map(block);
  if (story.length) story.at(-1).cache_control = KEEP;
  const w = state, gear = x => x.map(i => i.name).join(', ') || 'nothing';
  return [
    { ...block([`THE WORLD\n${world}`, bible ? `HIDDEN TRUTHS AND THE DESIGN OF THE SERIES (the reader must never be told these)\n${bible}` : ''].filter(Boolean).join('\n\n')), cache_control: KEEP },
    block(from ? 'THE PAGES (the earliest are left out)' : 'THE PAGES'), ...story,
    block(['END OF THE PAGES.',
      summary ? `THE EARLIER STORY, IN SHORT\n${summary}` : '',
      plan?.arc ? `YOUR ARC FROM LAST TIME\n${plan.arc}` : '',
      plan?.chapter ? `THE CURRENT CHAPTER\n${plan.chapter}` : '',
      plan?.narrator ? `THE LAST PLAN GIVEN TO THE STORYTELLER\n${plan.narrator}${plan.notes ? `\nNotes: ${plan.notes}` : ''}` : '',
      `THE READER: ${w.hero.name}, a ${w.hero.who}. Turns so far: ${turns}. Health ${w.health}. Coins ${w.coins}. Carries: ${gear(w.items || [])}. Gems: ${(w.gems || []).map(g => `${g.name} ${Math.round(g.held)}/${g.cap} J`).join(', ') || 'none'}. Kinds of mathemagics learned: ${(w.book || []).join(', ') || 'none'}. Promises: ${(w.promises || []).join(' / ') || 'none'}. Seen by others as: ${w.standing || 'nothing particular'}.`,
      `ALWAYS TRUE: ${(w.facts || []).join(' / ')}\nOPEN QUESTIONS NOW: ${(w.threads || []).join(' / ') || 'none'}`,
      `PEOPLE (the rules program's record; "here" means with the reader)\n${people}`, `PLACES\n${places}`,
      'Write the plan now, as the one JSON object.'].filter(Boolean).join('\n\n'))];
}

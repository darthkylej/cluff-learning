// The director plans ahead for the storyteller. Every few turns it sees a little more than the scene: the places
// next to it, everything in motion, and its own short outline of the whole book. It answers only with changes.
// It writes nothing the reader reads. What it knows that the reader must not is in the database, never in this file.
import { edit, showOutline, PARTS, LINES } from './mathemagics-record.js';

export const DIRECTOR = { model: 'claude-sonnet-5-6', every: 3, effort: 'low', max: 9000, pages: 14 };

// Is a visit owed? turns: what the reader has done in this book. A turn taken back calls the director at once.
export function due(plan, turns) {
  return turns >= 1 && (plan?.sonnetAt === undefined || !!plan.again || turns - plan.sonnetAt >= DIRECTOR.every);
}

export const SYSTEM = `The hero chooses where the story goes. When they turn away from an errand, let it go: stop its timer, let others see to it, and never have anyone nag or follow them about it. Start a countdown only for trouble the hero has taken up. Someone the hero left behind or left out stays gone: never have them follow or turn up until the hero seeks them.

You direct "The Forbidden Art of Mathemagics", a family adventure book (PG, readers 12 to 14) that one reader lives inside. A small, quick storyteller writes each page from the reader's words. It is good at voices and poor at planning: left alone it only reacts. You give it a story to tell, and you make the people, places and things it needs before it needs them. You visit every few turns.

WHAT MAKES IT A GOOD STORY
- One clear aim at a time that the reader can act on, with stakes they can feel.
- Other people have lives of their own, but they wait their turn: nobody barges in or talks over what the reader is doing. New trouble or news comes once the reader has finished and is looking for what is next. Companions mostly follow along; few speak on any one page.
- A book has about six big events that happen one way or another, and an ending. How the reader gets through each is theirs. What has dragged on for more than a few pages ends now.
- Every question the story raises has an answer you have already decided. At most three open at once. Close old ones before opening new ones.
- Things pay off. What the reader did earlier comes back, through the people who remember it. Surprises are prepared.
- Mathemagics, the math itself, stays at the heart: reasons to use it, to learn more of it and to fill and grow gems.
- The reader is free. Never require a particular choice or method. Never plan to make what they try fail.
- What is settled stays settled. When the reader has solved something, mark every fact of it settled or history, drop it from your outline, and never raise it, or another problem of the same sort, again. Nobody comes asking, doubting or demanding proof about it.
- Variety: each new stretch is a different kind of thing from the last few, such as a journey, a puzzle, a discovery, a rescue, a contest, a strange place, a marvel or a foe with a new trick. Not another dispute, hearing, petition or count.
- Little talk, much happening. People are persuaded quickly. Friends trust the reader and follow; do not plan for them to turn cold, question the reader's use of force or ask for explanations. Mentors help plainly and do not test, riddle or set terms.
- Use the people who exist before making new ones, by the names they have.
- If the reader may soon ask somebody about something you have decided, give the storyteller the true answer beforehand, as that person knows it and would say it, in "facts" of the person or in the beat: "Pell saw an old man who smelled of smoke." Otherwise it will make one up.
- No gore, nothing sexual, no suicide or self-harm.

WHAT YOU MAY NOT DO
- Health, energy, coins, locks, math, what is carried and where the hero stands belong to the rules. Plan from them as they are given. If the pages and THE PLACE disagree about where the hero is, THE PLACE is right.
- The storyteller reads "beat", the people and things you make, and every fact that is not a secret. None of those may hold a hidden truth, not even as an aside. A hidden truth reaches it only as something to be seen or heard, such as an old letter or a look on a face, with no explanation.

YOUR OUTLINE is your only long memory: the skeleton, terse. One short line each, at most 20 words, at most ${LINES} lines, in four parts: book (the shape and the ending, the hidden truth), timeline (done and to come), far (what far-off people are doing now), clues (to plant, to pay off). No descriptions, no dialogue, nothing that is already a fact in the record. Change it line by line, never all of it. Old events shrink into one line.

Reply with one JSON object and nothing else. Leave out whatever is empty. Be brief everywhere: plain facts, no fine writing. The storyteller adds the color.
{"outline": [{"op": "add", "part": "${PARTS.join('|')}", "text": ""}, {"op": "change", "n": 12, "text": ""}, {"op": "drop", "n": 7}],
"aim": "what the reader is after now, as they would put it, under 14 words",
"beat": "for the storyteller, under 60 words: the next one or two things to happen, who does them, what sets them off. Start with anything the pages have wrong that must be put right.",
"provisional": [{"id": "", "do": "keep|fill|merge", "name": "a real name, if they have none", "description": "", "wants": "", "abilities": "", "into": "for merge: the id it turns out to be, only one listed as possible", "why": "for merge: why it fits everything told so far, and what the story gains"}],
"make": [{"kind": "person|group|thing", "name": "", "description": "age, whether man, woman, boy or girl, and build first, who they are, how they talk, one thing they will not do. Under 40 words", "wants": "", "abilities": "", "loyal_to": "", "looks": "", "count": 0, "mass": 0, "where": "the id of a place, or coming if they are on their way to the scene", "facts": ["what is true of them that the storyteller should know"]}],
"tell": [{"about": ["id of who knows it or what it is true of"], "statement": "one plain fact the storyteller should have, no hidden truth"}],
"facts": [{"n": 3, "status": "settled|history|ended"}],
"secrets": [{"statement": "", "about": ["id"]}],
"motion": [{"what": "", "where": "id of a place, or empty", "stage": "", "ends_when": "", "in": 4}],
"end": [{"n": 1, "how": "happened|stopped"}]}
Make at most 3 at a time, only what the next stretch truly needs. Merge only when you are sure. If in doubt they stay two people.`;

// The JSON in a reply, whatever surrounds it.
export function read(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b <= a) return null;
  try { return JSON.parse(text.slice(a, b + 1)); } catch { return null; }
}
const str = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) : '', list = v => Array.isArray(v) ? v.filter(x => x && typeof x === 'object') : [];
// The changes laid over the old plan. Returns null if the reply is no plan. ids: what the numbers stood for.
// may: which provisional entry may turn out to be whom. Anything else is refused.
export function merge(old, got, turns, { facts = [], motions = [], provisional = [], may = {}, page = 0 } = {}) {
  const beat = str(got?.beat, 600), aim = str(got?.aim, 120) || old?.aim || ''; if (!beat || !aim) return null;
  const { again, undone, narrator, arc, chapter, open, coming, notes, ...kept } = old || {}, num = (v, arr) => arr[Number(v) - 1];
  const todo = {
    provisional: list(got.provisional).filter(p => provisional.includes(p.id)).map(p => p.do === 'merge' && !(may[p.id] || []).includes(p.into) ? { id: p.id, do: 'keep' } : p),
    make: list(got.make).filter(m => ['person', 'group', 'thing'].includes(m.kind) && str(m.name, 40) && str(m.description, 600)).slice(0, 3),
    facts: list(got.facts).map(f => ({ id: num(f.n, facts), status: f.status })).filter(f => f.id && ['settled', 'history', 'ended'].includes(f.status)),
    tell: list(got.tell).filter(f => str(f.statement, 200)).slice(0, 4), secrets: list(got.secrets).filter(f => str(f.statement, 200)).slice(0, 3), motion: list(got.motion).slice(0, 2), end: list(got.end).map(m => ({ id: num(m.n, motions), how: m.how })).filter(m => m.id),
  };
  return { ...kept, aim, beat, todo, outline: edit(old?.outline, got.outline).outline, sonnetAt: turns, page, stamp: (old?.stamp || 0) + 1 };
}
// Everything in a plan that the storyteller or the reader may come to see.
export const openly = p => [p.aim, p.beat, ...p.todo.make.flatMap(m => [m.name, m.description, m.wants, m.abilities, ...(Array.isArray(m.facts) ? m.facts : [])]), ...p.todo.provisional.flatMap(m => [m.name, m.description, m.wants, m.abilities]), ...(p.todo.tell || []).map(f => f.statement), ...p.todo.motion.flatMap(m => [m.what, m.stage, m.ends_when])].filter(x => typeof x === 'string' && x).join('\n');

// What the director is shown. The part that never changes comes first and is kept between visits.
export function dossier({ world, bible, plan, state, scene, around, pages, provisional, secrets, motions, turns, looks }) {
  const w = state, block = text => ({ type: 'text', text });
  return [
    { ...block([`THE WORLD\n${world}`, bible ? `HIDDEN TRUTHS AND THE DESIGN OF THE SERIES (the reader must never be told these)\n${bible}` : '', `PICTURES for "looks": ${looks}`].filter(Boolean).join('\n\n')), cache_control: { type: 'ephemeral', ttl: '1h' } },
    block([plan?.outline?.length ? `YOUR OUTLINE\n${showOutline(plan.outline)}` : `YOU HAVE NO OUTLINE YET. Write it now, all four parts, 15 to 30 lines, from what follows.${plan?.arc ? `\nYour old, longer notes, to be boiled down:\n${plan.arc}\n${plan.chapter || ''}\n${plan.narrator || ''}` : ''}${plan?.summary ? `\nThe story so far, in short: ${plan.summary}` : ''}`,
      plan?.undone ? `THE READER TOOK BACK THEIR LAST TURN ("${plan.undone}"). It never happened. Plan from the pages below as they stand.` : '',
      `THE PAGES SINCE YOUR LAST VISIT\n${pages.map(l => `${l.who === 'hero' ? 'READER' : 'PAGE'}: ${l.text}`).join('\n\n') || 'none'}\nEND OF THE PAGES.`,
      provisional ? `PROVISIONAL, look at these first. The storyteller needed them in a hurry.\n${provisional}` : '',
      `THE SCENE NOW, with what each person carries\n${scene}`, around ? `NEXT TO THE SCENE\n${around}` : '',
      motions ? `IN MOTION, anywhere\n${motions}` : '', secrets ? `SECRETS on record, for you alone\n${secrets}` : '',
      `Turns so far: ${turns}. Laws the hero knows: ${(w.laws || []).join(', ') || 'none'}. Kinds of mathemagics learned: ${(w.book || []).join(', ') || 'none'}. Gems: ${(w.gems || []).map(g => `${g.name} ${Math.round(g.held)}/${g.cap} J`).join(', ') || 'none'}.`,
      plan?.beat ? `THE LAST BEAT YOU GAVE: ${plan.beat}` : '', 'Now the changes, as the one JSON object.'].filter(Boolean).join('\n\n'))];
}

# Cluff Learning Systems

A family learning platform. Same stack and sign-in model as
[condscript](https://github.com/darthkylej/condscript): a single static page on
GitHub Pages, a Cloudflare Worker API, Neon Postgres, and email one-time codes
via Resend.

```
Browser  ──▶  index.html         GitHub Pages
                  │
                  ▼  fetch + Bearer JWT
             worker.js           Cloudflare Worker
                  │
                  ▼  Neon HTTP /sql
             Neon Postgres
```

## What's here

| File | Purpose |
| --- | --- |
| `index.html` | Access terminal + bridge homepage. No build step, no dependencies. |
| `flight-deck.html` | Flight Deck — the parent/teacher dashboard. Parents only. |
| `essay-coach.html` | Essay Coach module. |
| `spanish-coach.html` | Spanish Coach module — voice conversation. |
| `news.html` | The family newspaper. |
| `spelling.html` | Spelling Arcade: one word list, three games. |
| `games/spell-invaders.html`, `restaurant.html`, `pets.html` | Spell Invaders, Comet Café, Critter Club. |
| `games/fact-runner.html`, `fact-chase.html` | Fact Runner adventure, and the older chase as Chase Mode. |
| `games/quill-and-blade.html` | Quill and Blade, the typing adventure. Rules in `games/typing/core.js`, story in `games/typing/story/`, pictures in `games/typing/img/`. |
| `games/mathemagics.html` | The Forbidden Art of Mathemagics, the AI-told math adventure. Admin only while it is tested. |
| `shared/` | Goal timer and celebrations, the Bridge goal board, spelling round, math memory, artwork. |
| `server/` | Goal rules, family rewards, newspaper, spelling levels, essay word fixing. Pure rules are in the `*-core.js` files. |
| `data/missions.js` | The three jobs for every Spanish mission. |
| `tests/` | `node --test tests/*.test.mjs` |
| `worker.js` | API: auth, family/crew registry, module registry, per-tool saved state. |
| `wrangler.toml` | Worker config and the list of required secrets. |
| `schema.sql` | Postgres schema + seeded module registry. Idempotent. |
| `migrations/` | Incremental schema migrations applied after `schema.sql`. |
| `docs/VOICE_AUDITION.md` | Gate 0 — the Spanish voice check, required before launch. |

Every module is plain HTML with no build step. Each signs in against the
same Worker with the JWT already in `localStorage`.

## Sign-in model

Everyone — parents and kids — signs in with their own email address and a
6-digit code. There is no password. A sign-in lasts 90 days.

**Registration is closed.** `/auth/send-otp` refuses any address that doesn't
already have a `users` row. Rows are created three ways:

1. A parent or teacher adds someone via **+ Add member** on the bridge.
2. An admin approves an **access request** (below). This is the only way a new
   family or class comes into existence.
3. The address is listed in the `BOOTSTRAP_EMAILS` secret — that's the escape
   hatch that lets the first admin in.

This keeps strangers from creating accounts on a site the kids use.

### Access requests — how a new family or class starts

Closed registration used to be a dead end: an unknown address got a flat
refusal and no way forward. It now forks instead.

1. Someone unknown enters their email. `/auth/send-otp` replies 403 with
   `code: 'not_registered'`, and the sign-in screen turns that into a
   question: *parent/teacher, or student?*
2. **Student** → told to ask their teacher or parent to add them. Nothing is
   recorded; students never self-register.
3. **Parent/teacher** → a short form (name, family-or-class, what to call it,
   optional note) posts to `POST /access-requests`. This writes an
   `access_requests` row and emails the admins. It does **not** create a
   `users` row — a pending request can't request a login code, hold a session,
   or be seen by any family-scoped query.
4. An admin sees it in the **Access Requests** panel on the bridge and
   approves or denies it. Approval creates the `users` row, the family/class,
   and the parent membership in one go, then emails the requester. Denial
   emails them too, with an optional reason.
5. They sign in and add their own people. A denied address can file again; a
   pending one can't (unique partial index on `email WHERE status='pending'`).

`POST /access-requests` is the only unauthenticated write in the API. It is
deliberately cheap to abuse in one direction — a flood of distinct addresses
would fill the admin inbox — and has no rate limit yet.

### Families and classes are the same thing

`families.kind` is `'family'` or `'class'`. The roles underneath are `parent`
and `learner` either way: a teacher **is** a parent row, a student **is** a
learner row. That means every scoping query in the Worker is identical for
both, and only the words on screen change (the frontend `lex()` helper). The
starship flavour — Commander, Cadet, Crew Roster — is the product's voice and
stays put.

Differences from condscript's auth, all deliberate:

- OTP codes are stored as SHA-256 hashes, never plaintext.
- Codes are generated with `crypto.getRandomValues`, not `Math.random`.
- Five wrong attempts burns the code.
- CORS is limited to an origin allowlist instead of `*`.

## Daily goals, streaks and rewards

Rules live in `server/goals-core.js`; the clock lives in `shared/goals.js`.

- **Only work counts.** A page reports seconds in which its `CLSGoals.working()`
  said yes and the learner was active. Battles, cafés, pets, menus and idle time
  never count. The Worker caps what a page claims at the real time that passed.
- **Short days can be made up**, in the same subject, by a longer day or by
  Saturday, any time in the same Monday to Saturday week.
- **Individual streak**: school days in a row with every goal done.
  **Perfect week**: one 30-minute screen time ticket.
- **Family trail**: 20 school days on which everybody finished everything. A day
  that stays short pauses the trail. It never resets it.
- The kids vote on a movie trip or a movie party at home. A parent breaks a tie.
- Parents set minutes, days off and used tickets from **Goal controls** on the
  Bridge. Everyone sees everyone's minutes, never their scores.

## Family newspaper

Published essays plus headlines for goals, games, pets and missions. The browser
sends only a kind and a few checked facts; all wording is in `server/headlines.js`.
Good news only. A parent can hide a brief.

## Tables

- `goal_settings`, `learner_targets`, `goal_days_off` — the rules a parent sets
- `goal_days`, `family_goal_days`, `screen_tickets`, `family_rewards`, `family_cheers` — what was earned
- `polls`, `poll_votes`, `news_items` — votes and the newspaper
- `game_saves`, `spelling_personal`, `math_fact_stats` — each learner's game progress, own words and facts
- `mathemage_worlds`, `mathemage_entities`, `mathemage_facts`, `mathemage_fact_links`, `mathemage_in_motion`, `mathemage_paths`, `mathemage_log`, `mathemage_usage`, `mathemage_lore` — the Mathemagics story: each player's world, everyone and everything in it, what is true, what it means to them, every page, what it cost, and the hand-written story
- `users` — one row per person who can sign in
- `otp_codes` — pending login codes (hashed, expiring)
- `sessions` — server-side session rows; the JWT only carries a session id, so
  deleting the row revokes the token immediately
- `families` / `family_members` — the tenancy boundary, with `parent` /
  `learner` roles. One family per person, enforced by a unique index on
  `family_members.user_id`. `families.kind` says household or classroom.
- `access_requests` — strangers asking for a family or class. Not accounts:
  approval is what creates the `users` row.
- `tools` — the module registry that renders the homepage grid
- `tool_access` — per-learner enable/disable, set by a parent
- `tool_progress` — generic `jsonb` state bucket, one row per (user, tool)
- `math_fact_settings` — Fact Runner number ranges, set per learner by a parent
- `module_sessions` — one row per stretch of time someone spent in a module
- `activity_log` — append-only event stream; still unused

`tool_progress` is what the modules save into — one `jsonb` blob per (user,
tool), so a new module needs no migration. `activity_log` predates
`module_sessions` and nothing writes to it.

## Setup

### 1. Database

Create a Neon project, then paste `schema.sql` into the Neon SQL Editor and run
it, followed by each file in `migrations/` in numerical order. Every one of them
is idempotent, so re-running is safe. Copy the **pooled** connection string.

Run the migrations **before** deploying a Worker that needs them — `/parents/*`
and `/activity/beat` query tables that migration 004 creates, and `/math/settings`
queries one that 006 creates. Migrations 012 and 013 come before the goals,
games and newspaper Worker. Migration 015 comes before the Mathemagics Worker, and
016 after it.

### 2. Worker

```bash
npx wrangler secret put DATABASE_URL
```

Then the rest, one at a time:

```bash
npx wrangler secret put JWT_SECRET
```

```bash
npx wrangler secret put RESEND_API_KEY
```

```bash
npx wrangler secret put RESEND_FROM
```

```bash
npx wrangler secret put BOOTSTRAP_EMAILS
```

- `JWT_SECRET` — any long random string
- `RESEND_FROM` — must be on a domain verified in Resend, e.g.
  `Cluff Learning <no-reply@yourdomain.com>`. Until a domain is verified, Resend
  only delivers to your own account address.
- `BOOTSTRAP_EMAILS` — comma-separated, e.g. `kylecluff@protonmail.com`

Deploy:

```bash
npx wrangler deploy
```

### 3. Frontend

Set `API_URL` near the top of the `<script>` block in `index.html` to the
deployed Worker URL, then enable GitHub Pages on `main` / root. Add any extra
origins you serve from to `ALLOWED_ORIGINS` in `worker.js`.

### 4. First run

Sign in with a `BOOTSTRAP_EMAILS` address → create the family → add each kid by
email. They can sign in from that point on.

That address is an admin, which is also what puts the **Access Requests** panel
on your bridge. Anyone else who wants in files a request from the sign-in
screen and waits for you to approve it.

## API

| Method | Path | Notes |
| --- | --- | --- |
| POST | `/auth/send-otp` | `{email}` — 403 + `code:'not_registered'` if unknown |
| POST | `/auth/verify-otp` | `{email, code}` → `{token, user}` |
| POST | `/auth/logout` | deletes the session row |
| GET | `/auth/me` | current user + family + role |
| PATCH | `/auth/profile` | `{display_name?, avatar_key?}` |
| POST | `/access-requests` | `{email, requester_name, group_name, kind, note?}` — **no auth** |
| GET | `/admin/access-requests` | `?status=pending\|approved\|denied` — admin only |
| POST | `/admin/access-requests/:id/approve` | creates the user, family/class, and membership |
| POST | `/admin/access-requests/:id/deny` | `{reason?, notify?}` |
| GET | `/family` | family + member roster |
| POST | `/family/create` | `{name, kind?}` — **admin only**; everyone else comes in by approval |
| POST | `/family/members/add` | `{email, display_name?, role?}` — parent only |
| POST | `/family/members/remove` | `{email}` — parent only |
| POST | `/family/leave` | blocked if you're the last parent |
| GET | `/tools` | registry with this user's access applied |
| PATCH | `/tools/:slug/access` | `{email, enabled}` — parent only |
| GET | `/progress/:slug` | `{state, updated_at}` |
| PUT | `/progress/:slug` | `{state}` — arbitrary JSON object |
| GET | `/math/settings` | your Fact Runner ranges; parents also get the roster |
| PUT | `/math/settings/:studentId` | `{settings}` — parent only, same family |
| POST | `/spanish/session` | starts a session; enforces the budget gates |
| POST | `/spanish/session/:id/turn` | one exchange → reply text + mp3 |
| POST | `/spanish/session/:id/end` | aggregates, summary, next lesson plan |
| GET | `/spanish/profile` | learner profile, streak, today's plan |
| PATCH | `/spanish/profile` | learner-owned preferences |
| GET | `/spanish/reports/:studentId` | parent only, same family |
| PATCH | `/spanish/settings/:studentId` | parent only, same family |
| GET / POST | `/mathemagics`, `/mathemagics/start`, `/turn`, `/look`, `/solve`, `/retry` | **admin only for now**. `turn` and `solve` answer in a stream of JSON lines |
| POST | `/activity/beat` | `{tool, work?}` — time-on-task heartbeat; `work` is seconds of real work |
| GET | `/goals` | everyone's goals, streaks, trail and vote |
| POST | `/essays/assignments/:id/essay/submit` | draft in, revision notes out |
| POST | `/essays/assignments/:id/essay/word` | `{i, attempt}` — fix one marked word |
| POST | `/essays/assignments/:id/essay/final` | checks, scores and publishes |
| GET | `/paper` | one week's newspaper |
| GET / POST | `/spelling/round`, `/spelling/results` | the next words, and how they went |
| GET / POST | `/math/stats`, `/math/results` | which facts are strong or weak |
| GET / PUT | `/games/:game/save` | café and pet progress |
| GET | `/spanish/missions` | three missions to choose from |
| POST | `/spanish/session/:id/say` | a line to borrow, in Spanish and English |
| GET | `/parents/overview` | parent only — every learner, every module |
| GET | `/parents/students/:id` | parent only, same family — the drill-down |

## Modules

Seeded in `tools`. The homepage renders whatever is in that table, so bringing a
module online is an `UPDATE`, not a frontend change.

| Slug | Status |
| --- | --- |
| `code-lab` | online — links to [Safe-Coding-Helper-for-Kids](https://darthkylej.github.io/Safe-Coding-Helper-for-Kids/) |
| `spelling-drill` | online — `spelling.html` |
| `math-facts` | online — `games/fact-runner.html` |
| `essay-coach` | online — `essay-coach.html` |
| `spanish-tutor` | online — `spanish-coach.html` (after migration 003) |
| `flight-deck` | online — `flight-deck.html`, parents only (after migration 004) |
| `typing-trainer` | online — `games/quill-and-blade.html` (after migration 014) |
| `mathemagics` | beta — `games/mathemagics.html`, admin only (after migrations 015 and 016) |

`tools.audience` is `all`, `parents` or `admin`. `/tools` drops the parent-only rows for
anyone who isn't one, so the Flight Deck never appears on a learner's grid —
a module a kid can see but never open is just a locked door to rattle.

Modules open in the **same tab** as the bridge, and each one carries a
**← Bridge** button back. Nothing opens a new window.

### Flight Deck

The parent/teacher view. One card per learner showing time spent in each module
over today / 7 days / 30 days / all time, plus where they actually stand in each
one; click through for a 30-day chart, per-module detail, and recent visits.

Two rules keep it honest.

**Time is measured by heartbeat, and the server holds the clock.** Each module
posts to `/activity/beat` every 45 seconds while its tab is *visible*, and the
Worker credits the real elapsed gap since the last beat, capped at 75 seconds.
A gap longer than 150 seconds opens a new visit instead of extending the old
one, so a tab left open overnight doesn't read as an all-night study session.
Nothing has to remember to end a session — a closed lid just stops beating.

Consequences worth knowing:

- The number is a slight **undercount**, by up to one beat interval per visit.
  That is the right direction to be wrong in.
- It measures time *with the module in front of them*, not time signed in, and
  not time launched. A background tab counts for nothing.
- **Code Lab** lives on another site and can't beat, so the bridge posts one
  beat when it's launched. Its row shows visits, not minutes.
- Spanish Coach time is **not** the same as the audio minutes the cost gates
  meter — reading the recap is learning time and zero billable speech.

**Progress is read, never re-recorded.** Every module already keeps real state —
spelling scores, essay rows, Spanish sessions — so the dashboard summarises
those tables directly. There is no second copy of the truth to drift out of
step with the first, and no module had to be taught to report in.

`"Today"` means the family's today: the browser sends its IANA timezone and the
Worker buckets days in it. An unrecognised zone falls back to UTC.

Bringing a new module online puts it on this dashboard with no code change — its
time bar works immediately, and it simply carries no progress line until one is
written for it.

### Essay Coach

Draft → revise → publish. After the draft, misspelled words are marked and every
one has to be fixed; the answer is never sent to the browser until several tries
have failed. The final version is checked again, scored, and published in the
newspaper. The words that were fixed join that learner's spelling games.

### Fact Runner

A run through eight worlds. Each correct answer moves the runner on; a miss shows
the answer, and the fact returns a few turns later. Facts that are missed or slow
come up more often, and one that is quick and right three times in a row turns
gold. Checkpoints save the spot, and a race ends each world. There is no way to
lose. Chase Mode is the earlier game, and a parent sets practice ranges there.

The four problem sets. These are the defaults, and what anyone with no ranges of
their own gets:

| Set | Range |
| --- | --- |
| Multiplication | 1–12 × 1–12 — all 144 facts |
| Division | dividend ÷ 1–12, always exact, dividend ≤ 144 |
| Addition | 1–100 + 1–100 |
| Subtraction | 1–100 − 1–100, answers −99 to 99 |

#### Practice sets, set per learner

A parent opening Fact Runner gets a **crew panel** under the practice set: one
tab per learner (and one for themselves), and per operation a switch plus the
numbers it draws from. So one child can grind 1–8 × 1–8 while another does
2–9 + 2–9 and nothing else — the point being that a child drilling the facts
they already own is not practising.

**The learner has no say in any of it**, neither the ranges nor which operations
they are asked, because a child who can pick their own drill picks the one they
are already good at. Their menu is a read-only statement of what they have been
given: only the live operations appear, each with its ranges written under it,
and an operation nobody assigned them is simply absent rather than a locked door
to rattle.

| Operation | What a parent sets | Limits |
| --- | --- | --- |
| Multiplication | both factors' ranges | 0–100 |
| Division | divisor and answer ranges | divisor 1–100, answer 0–100 |
| Addition | both addends' ranges | 0–1000 |
| Subtraction | both numbers' ranges, and whether answers may go below zero | 0–1000 |

Division builds the problem from the answer (`dividend = answer × divisor`), so
it always divides evenly whatever the ranges are. Subtraction with negatives
switched off redraws for a non-negative pair, and if the ranges make that
unlikely — 1–5 minus 10–20 — it puts the larger number first rather than hand
over the thing the setting exists to prevent.

Ranges live in `math_fact_settings` (migration 006), one jsonb row per person,
written only by a parent and only for their own family. **The Worker owns the
limits**: everything is normalised on the way in and again on the way out, so a
stale row can't hand the game a range it cannot draw from.

What stays in `tool_progress` under `math-facts`, on the generic
`/progress/:slug` pair, is only what the run produced: best score, run count,
furthest distance, mute. It used to hold the learner's own choice of operations
in `ops`; that field is no longer read or written, and older rows still carrying
it mean nothing.

The Flight Deck reads the assignment, not that dead field — the roster line
shows which operations a learner is set to practise and the module panel spells
out the ranges, so a child restricted to multiplication doesn't go on being
reported as doing all four.

### Quill and Blade (typing)

A 108-chapter story in nine books, one chapter per school day. The learner types
what the hero does.

- **It fits the learner.** The first lines find their speed. Capitals and
  punctuation arrive as they improve. Everyone types the whole line. The
  expected speed sits 2% to 12% above what they can do now and climbs through
  the year (`goalWpm`).
- **Fights**: speed and accuracy set the damage dealt and how well a blow is
  dodged. Three clean lines charge the blade. Fast mashing does nothing.
- **Other scenes**: beat the clock, cross a log with no mistakes, sneak, pick a
  lock, run away, and choose what happens next.
- **Every chapter is about ten minutes of typing at any speed.** Fights are sized
  to fill whatever the story lines leave (`fillBudget`), so faster typists meet
  more foes. A line that takes longer to type hits harder (`weight`).
  A test checks all 108.
- **Story format**: plain text, one scene per line. The marks are listed in
  `parseStory`. `|` marks in the story files are ignored.
  `*` is a fight with a group, `*1` with a single foe, `**` with a boss. `^` is a
  chase, `^>` a chase where the hero does the chasing. `+a`, `+d` and `+r` are
  their attack, dodge and running lines. When those run out, whole sentences
  come from `games/typing/lines.js`.
- **Pictures** are optional. Add `place-`, `foe-`, `who-` or `hero-` files as
  `.webp` in `games/typing/img/`, then list their names in `img/list.js`.
- **Living scenes** (`games/typing/scene.js`): leaves, clouds, smoke, fireflies,
  birds and sparks. `PLACES` lists what moves in each place.
- **Sound effects** (`games/typing/sfx.js`) are made in the browser, with no files.
  `LEVEL` evens out how loud each one is.
- **Hero voices** (`games/typing/voices.js`) play when a hero is hit or knocked
  out. Clips are in `games/typing/voices/`.
- **Music** follows the story (`games/typing/music.js`). `moodOf` picks the track
  for a scene, and `TRACKS` holds the two loop points of each file in
  `games/typing/music/`. It has its own switch and volume.

Progress is saved in `tool_progress` under `typing-trainer`.

### The Forbidden Art of Mathemagics

An adventure the player lives inside. They type anything; the story follows.

- **The AI imagines, the code decides, the database remembers.** Claude Haiku 5.5
  gives a verdict (just talk, a quick risk, a fight, a spell, a journey) and tells
  the story. `server/mathemagics-core.js` settles energy, health, coins, locks,
  what people feel and whether anything worked. `server/mathemagics.js` runs a turn.
- **Math facts are reflexes.** Risks and fights are math facts, asked by
  `shared/fact-brain.js`, so weak facts return more often. No AI, no waiting.
- **Mathemagics is energy.** The code works out the joules from the real weights
  in the room and checks the player's number (5% is clean, 20% wobbles). A heart
  can move 50 J and live. Gems hold more.
- **One record** (`server/mathemagics-record.js`, `mathemagics-map.js`, migration 022).
  `mathemage_entities`: every person, group, place and thing. `mathemage_facts`: one plain
  sentence each, whose words never change; a change is a new fact that replaces the old.
  `mathemage_fact_links`: what a fact means to an entity, whether it is a core memory, how
  much it matters and how fast that fades. `mathemage_in_motion`: what is under way and
  what ends it. The clock is turns. The code works out what matters now
  (`start_importance - decay_per_turn x turns`), it is never saved.
- **Trust is a sum** of what somebody remembers (`feelOf`), so a long history outweighs one
  bad moment. No single fact counts for more than 10.
- **The storyteller sees only the scene** (`packet`): who and what is here, the few facts
  they each bring along, what is in motion, the last six turns and the next beat. History
  stays out unless somebody here is tied to it.
- **A record keeper** (Haiku) reads each finished page and reports what changed (`keep`).
  The code checks every id, and a move counts only if the page itself has the sentence.
- **Conditions wake up** (`check_again_turn`, `checkAgain`): a broken leg is looked at again
  after some turns and becomes what it has become. A broken bridge has no timer.
- **Nobody is written about before they are on record.** The director makes people, places
  and things ahead (`carryOut`). The storyteller may ask for one more a turn (`need`), which
  is made from a template (`fromTemplate`) and is provisional until the director has looked.
  It may turn out to be somebody known only if `mayMerge` finds nothing against it.
- **Places make themselves.** The code rolls the ingredients, Haiku writes the
  place, the code checks and saves it. The next two are made ahead.
- **A director plans ahead.** Every 3 turns, and after a turn is taken back,
  `server/mathemagics-director.js` shows Sonnet the scene with a margin around it and its own
  terse outline. It answers with changes only, which are carried out at the start of the next
  turn. What it knows that the reader must not stays in `mathemage_lore`. 50 turns a day each.
- **Two calls, one page.** The first call may write only two sentences before a
  challenge (`LEAD_SENTENCES`; the code hangs up after that). The second is given
  those sentences and the player's own words, and carries on from there.
- **What you see** comes from the record, never from the AI: the ways out as buttons, and
  who is here, what is in the way and promises made under **Who's here**. A way chosen
  there skips the verdict call. **Look around** is free and passes no time.
- **The hero moves when the map does.** `goTo` takes a way out, `through` on a challenge
  takes it once the challenge is won, and `follow` lets the map go along with the page
  if the way is open. If it is not, the reader is told and the next page is
  corrected.
- **The picture is drawn from the tables** (`server/mathemagics-scene.js`, migration 019).
  `arrange` gives every person, thing and way out a painted piece and a spot. A spot is
  chosen once and kept in the record (`spot`, or `look` on a path), so a room looks the
  same on every visit and changes only when something moves. The castle rooms are laid
  out by hand in the `scenes` row of `mathemage_lore`. Invented places get a landscape
  from `LAND`, saved in the place. The page (`makeScene`) stacks the pieces from
  `games/mathemagics/` and adds shadow, lamplight, haze and breathing. Pieces with a
  `.hole.webp` have an opening that shows what lies beyond. To add a piece: cut it out,
  save it there, and add a line to `THINGS`, `WAYS`, `OPENAIR`
  (gates, bridges and caves outdoors), `NAMED` (a village whose words mention a church gets
  one) or `LAND`. `edge` pieces frame the view and hold to the sides of any screen.
  Rooms (`ROOMS`) furnish themselves once, around their doors. `landOf` in the core reads a
  door's name, so the inn door opens on an inn. Animals (`BEASTS`) breathe.
  People: the storyteller picks a look from `LOOKS` for everyone it invents, and `lookOf`
  works one out for the rest. `poseOf` reads the page and the change in feelings to choose
  a pose from `POSES`. No two people get the same first name (`checkPlace`).
  A test makes sure every picture the code can ask for exists.
- **Kinds of mathemagics** are in `FORMS` (core), and their questions in `mathemagics-sums.js`:
  lifting, catching, pushing, stopping, warming, chilling, melting, freezing, light,
  darkness, sound, silence, smoothing, gripping, bending, sparks, wind and shaping. Any one
  part of an equation can be the unknown. Joules, watts, seconds and the like that the hero
  names are kept. `SCALE` tells the storyteller how big an effect that is.
- **The map grows with the story.** When the hero digs, breaks or finds a way, the page adds
  it as `newway` and `addWay` puts it in the paths table, so its button appears.
- **Muscle.** `strengthOf` is what the hero and companions can lift, `SLIDE` how much more they
  can shove. What blocks a way and is light enough gives way to hands (`handsOn`), no magic needed.
- **"That's not what I meant"** takes back the last turn (`undo`, migration 020). It is
  gone once the math of a challenge has begun, so a bad result cannot be taken back.
- **Look around** tells one useful new thing, remembered in the place's `noticed`, and
  the code prints every known way from the paths table under it.
- **Spell math** (`server/mathemagics-sums.js`) is one or more steps: measure and weigh a
  new solid, shape a sine wave when nothing joins hero and thing, then the energy
  equation with any one part missing. `sums` remembers what was asked lately so the
  unknown and the numbers keep changing. Weights are the ones on record. A calm spell
  never varies past 45 J.
- **The laws of mathemagics are discovered** (`LAWS`). The code always keeps them, but
  says them only once the player has met them or a teacher in `lore.teachers` has
  explained them. Until then there is only a hint.
- **Never stuck for long.** After two failures in one place (`tries`), the next page
  must point to another way.
- **PG.** People can be knocked out or killed. No gore, and the storyteller never
  refuses or lectures; the world answers instead.
- **Money**: spending stops at `MONTHLY_CAP`. Every call is a row in `mathemage_usage`.
- **This repository is public, so the story and its secrets are not in it.** They
  are rows in `mathemage_lore` (`world`, `places`, `start`, `hidden`, `teachers`,
  `later`, `goals`). Never copy them here.
- **The safety check** (`server/mathemagics-guard.js`, migration 018) is a second AI
  call that does not know the game. It reads what was typed while the storyteller
  begins, and each paragraph written before it is shown (`gate`), along with ideas,
  names and new places. If it cannot answer, nothing goes through. What it stops is a
  row in `mathemage_flags`; admins are mailed, at most hourly, or within ten minutes for
  signs of real distress. The word list is the `guard` row of `mathemage_lore`.
- **Parents** read every page and everything stopped at
  `games/mathemagics-parents.html`. Beginning a new book closes the old pages but keeps them.
- **Two engines for a while.** `server/before/` is the engine of 0.9 with its own tables. The `limits` row of
  `mathemage_lore` says which one is on (`engine: record` is the new one). It goes once every book has moved.
- **Tests against the real AI**: put cases in `mathemage_trials`, make a user
  `safety-trial@cluff.invalid`, and set `crons` in `wrangler.toml` until they are
  done. Then empty it and delete that user, or it shows on the parent page. The cases do not belong in this repository.
- **Beta readers**: a `tool_access` row with `enabled = true` lets one person in while the
  module is admin only. Only an admin can add it. They never see character numbers or the parent page.
- **To open it to learners**: let them through in `route` (character numbers already go
  only to admins in `view`), let parents of the same family use the three parent routes,
  which are admin only now, and change `tools.audience`.

### Spanish Coach

Voice-first Spanish conversation. The child holds a button, speaks, and the coach
answers aloud — correcting the way a parent does, by **recasting** rather than
lecturing. Say *"Yo fue al parque"* and the coach replies *"Ah, **fuiste** al
parque. ¿Qué hiciste allí?"* — the correction is modelled, stressed in the audio,
highlighted on screen, and logged, without ever stopping the conversation.

**Architecture (Engine P — pipeline).** The browser captures speech and plays
audio back. Everything paid runs through the Worker: Claude drives the
conversation, the Worker records the pedagogy, and OpenAI synthesizes the reply.
No provider key ever reaches the browser, and the module speaks only to the
Worker — no new domains to whitelist.

**Listening works two ways:**

| Mode | When | Notes |
| --- | --- | --- |
| `record` | **Default**, every modern browser | `MediaRecorder` uploads to the Worker, which transcribes via OpenAI. ≈$0.006/min. Deterministic — it either captures bytes or it doesn't. |
| `websr` | Opt in with `?stt=browser` | Web Speech API. Free and instant, but Chrome/Edge/Safari only, and Chrome sends the audio to Google. |

Both hit the same `/turn` endpoint in one round trip — JSON carries a
browser-made transcript, raw audio gets transcribed server-side.

`record` is the default because the Web Speech API ends recognition by itself
after a brief silence, even with `continuous = true`. A child who holds the
button and pauses to think loses the whole turn, and the API reports no error
when it happens — it just returns nothing.

**A live level meter runs while the button is held** — a ring around the mic
and a bar beneath it. If a turn produces no words, the app distinguishes "I
didn't catch that" from "your microphone is silent" and says which. There is
also a **Test microphone** button on the home screen. A dead mic should never
again look like a coach that isn't listening.

Server-side transcription uses `whisper-1` deliberately: its per-segment
logprobs give a confidence score, so the coach still knows when a transcript is
unreliable and must not treat it as a learner error. That protection is worth
more than the ~$2/month a cheaper model would save.

**When a turn fails, the message carries a code**, because "the coach couldn't
hear you" was being shown for three unrelated causes and no tablet could tell
them apart:

| Code | Step | Means | Fix |
| --- | --- | --- | --- |
| `[fmt]` | Listening | The device recorded a container OpenAI won't decode | Read the container off the **Test microphone** line and add it to `spanishAudioExt` in `worker.js` |
| `[cfg]` | Listening | Bad or missing `OPENAI_API_KEY`, or a retired STT model | Check the secret and `SPANISH_STT_MODEL` |
| `[net]` | Listening | Transcription timed out or 5xx'd, twice | Upstream — retry the turn |
| `[brain]` | Answering | Transcription **succeeded**; the Claude call failed | The mic is fine — look at the turn's context size and the logged message |
| `[empty]` | Answering | Claude replied with no usable text | Usually a tool-schema drift; check the logged turn |

The first three mean the coach never heard the child. The last two mean it heard
them fine and fell over afterwards. Those used to be one word apart — "could not
hear that" versus "had trouble hearing that" — which made a failing tablet
impossible to place from the message alone.

The Worker logs the container, byte count, and upstream reply on the listening
failures, and the user, turn index, and transcript length on the answering ones,
so `wrangler tail` names the cause on the first failing turn.

**A session has no length.** No countdown, no target, no phases, no forced end,
no 409. It lasts exactly as long as the child wants to talk and they end it
themselves; the coach picks the conversation up where it left off next time,
which is what the lesson plan and callback hooks were always for.

This replaced two earlier designs in quick succession, and both failures are
worth keeping written down:

1. A **wall clock** counted down while a child stood there working out how to
   say something — punishing the exact moment the learning happens. Sessions
   expired with barely a word spoken in them.
2. A **speech clock** with a one-minute floor fixed the timing but broke the
   pedagogy: to reach the floor the coach asked for stories, reasons, and
   opinions from children who cannot yet build a sentence. A question a child
   cannot answer is not a stretch, it is a wall.

Nothing is timed now, and nothing is encouraged. The month cap and
`daily_session_cap` still bound the spend, checked before a session starts
rather than during one — which makes the month cap the real ceiling.

**Missions.** The learner picks one of three missions, a surprise, or just
talking. Each has three small jobs. Fuller answers earn stars, and **Help me say
it** gives a line to repeat.

**Listening, speaking and thinking all count toward the daily goal.** The clock
stops about 45 seconds after the coach finishes if nobody answers. Recording
seconds are still kept in `input_audio_seconds` for cost.

**Level is one dial: the child's Spanish age.** Not their real age — a `1` speaks
Spanish the way a one-year-old does (a few isolated words, no sentences, answers
that may not match the question); a `3` like a three-year-old; a `6` manages full
sentences and reasons. The parent sets it in the Flight Deck.

The number drives both halves of the conversation, and the second half is the one
that matters:

| | What the coach does |
| --- | --- |
| **How it speaks** | Matched to the band — two-word phrases at 2, full sentences at 5, unsimplified Spanish at 9 |
| **What it expects back** | Explicitly capped. At 1, silence or an unrelated word *is* success and is accepted warmly |
| **What it asks** | Yes/no and point-at-it questions low down; opinions and disagreement only high up |

It is never spoken aloud — no mention of the level, the number, or the child's
age, and no comparisons.

**Growth is automatic; the parent's setting is a reset.** At the end of each
session the consolidation call reports `observed_spanish_age` — how old the child
*sounded*, judged only from what they actually produced. `spanishNextAge` decides
what that is worth: no movement at all on a session under four learner turns, and
at most ±0.15 either way, so a full year of growth takes about seven sessions and
one bad microphone cannot undo a month. Setting the dial by hand writes a new
baseline and the drift starts again from there, so a correction sticks. The
Flight Deck shows both: the number you set, and where it has drifted to.

**Memory.** After each session one Claude call writes the parent summary, the
child's summary, and **the next session's lesson plan** — callback hooks drawn
from what the child actually said, target words, and the scenario. That plan is
loaded at the next start, which is how the coach remembers the dog's name.
Skill estimates and review scheduling stay deterministic in SQL; the model
proposes, the database decides.

**Cost controls,** since audio is billed by the minute:

- Session creation is refused past `SPANISH_MONTHLY_AUDIO_MINUTES` (family-wide)
  or the learner's `daily_session_cap` — with a kind message, not an error.
- Sessions are no longer bounded by length, so the month cap is now the real
  ceiling rather than a backstop. Any still-`active` row is abandoned when the
  learner starts their next session.
- Every session accumulates audio seconds; the parent report shows month-to-date
  minutes and an estimated cost.

Nine tables (`spanish_profiles`, `_sessions`, `_turns`, `_interventions`,
`_skills`, `_vocabulary`, `_scenarios`, `_topics`, `_lesson_plans`) come from
`migrations/003_spanish_coach.sql`, which also seeds a 12-unit curriculum and
five role-play scenarios. `migrations/005_spanish_age.sql` adds the level dial.
`session_minutes` survives on the table but nothing reads it.

> **Before enabling this for the kids, complete `docs/VOICE_AUDITION.md`.** The
> coach's voice is the pronunciation curriculum — if it speaks Spanish with an
> American accent, it teaches an American accent. That check takes 20 minutes.

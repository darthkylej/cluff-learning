-- ============================================================
--  012 — Daily goals, family rewards, spelling games, per-fact
--  math memory, essay revision and the family newspaper.
--  Additive and idempotent. Run BEFORE deploying the Worker.
-- ============================================================

-- ── Work time ──────────────────────────────────────────────────
-- `seconds` stays what it was: time with the module on screen.
-- `work_seconds` is the part that counts toward a goal: spelling, not
-- battling; answering facts, not cutscenes; talking or listening, not
-- an idle page.
ALTER TABLE module_sessions ADD COLUMN IF NOT EXISTS work_seconds integer NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS module_sessions_user_started_idx ON module_sessions (user_id, started_at DESC);

-- ── Goals ──────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS goal_settings (
  family_id   uuid PRIMARY KEY REFERENCES families(id) ON DELETE CASCADE,
  timezone    text NOT NULL DEFAULT 'America/Chicago',
  start_date  date NOT NULL DEFAULT CURRENT_DATE,
  reward_days integer NOT NULL DEFAULT 20 CHECK (reward_days BETWEEN 1 AND 200),
  paper_name  text
);

CREATE TABLE IF NOT EXISTS learner_targets (
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  tool_slug  text NOT NULL REFERENCES tools(slug) ON DELETE CASCADE,
  minutes    integer NOT NULL CHECK (minutes BETWEEN 1 AND 240),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, tool_slug)
);

-- user_id NULL = a day off for the whole family.
CREATE TABLE IF NOT EXISTS goal_days_off (
  id         bigserial PRIMARY KEY,
  family_id  uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id    uuid REFERENCES users(id) ON DELETE CASCADE,
  d          date NOT NULL,
  reason     text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS goal_days_off_once
  ON goal_days_off (family_id, d, COALESCE(user_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- A finished day is written once and stays finished.
CREATE TABLE IF NOT EXISTS goal_days (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  d           date NOT NULL,
  finished_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, d)
);
CREATE TABLE IF NOT EXISTS family_goal_days (
  family_id   uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  d           date NOT NULL,
  finished_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (family_id, d)
);

CREATE TABLE IF NOT EXISTS screen_tickets (
  id         bigserial PRIMARY KEY,
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  week_start date NOT NULL,
  minutes    integer NOT NULL DEFAULT 30,
  earned_at  timestamptz NOT NULL DEFAULT now(),
  used_at    timestamptz,
  UNIQUE (user_id, week_start)
);

-- ── Votes (movie reward, newspaper name) ───────────────────────
CREATE TABLE IF NOT EXISTS polls (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id  uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('reward','paper_name')),
  ref        text NOT NULL DEFAULT '',
  title      text NOT NULL,
  options    jsonb NOT NULL,
  status     text NOT NULL DEFAULT 'open' CHECK (status IN ('open','tie','closed')),
  winner     text,
  created_at timestamptz NOT NULL DEFAULT now(),
  closed_at  timestamptz,
  UNIQUE (family_id, kind, ref)
);
CREATE TABLE IF NOT EXISTS poll_votes (
  poll_id  uuid NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  choice   text NOT NULL,
  voted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, user_id)
);

-- One row each time the trail fills. `n` counts from 1.
CREATE TABLE IF NOT EXISTS family_rewards (
  family_id  uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  n          integer NOT NULL,
  days       integer NOT NULL,
  reached_at timestamptz NOT NULL DEFAULT now(),
  enjoyed_at timestamptz,
  PRIMARY KEY (family_id, n)
);

-- Cheers and pet gifts between siblings.
CREATE TABLE IF NOT EXISTS family_cheers (
  id         bigserial PRIMARY KEY,
  family_id  uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  from_user  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  to_user    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL CHECK (kind IN ('cheer','gift')),
  item       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  seen_at    timestamptz
);
CREATE INDEX IF NOT EXISTS family_cheers_to_idx ON family_cheers (to_user, kind) WHERE seen_at IS NULL;

-- ── Newspaper ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS news_items (
  id         bigserial PRIMARY KEY,
  family_id  uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id    uuid REFERENCES users(id) ON DELETE CASCADE,
  kind       text NOT NULL,
  headline   text NOT NULL,
  body       text NOT NULL DEFAULT '',
  data       jsonb NOT NULL DEFAULT '{}'::jsonb,
  dedupe_key text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  hidden_at  timestamptz,
  UNIQUE (family_id, dedupe_key)
);
CREATE INDEX IF NOT EXISTS news_items_family_idx ON news_items (family_id, created_at DESC);

-- ── Game saves (restaurant, pets) ──────────────────────────────
CREATE TABLE IF NOT EXISTS game_saves (
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game       text NOT NULL CHECK (game IN ('restaurant','pets')),
  state      jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, game)
);

-- ── Spelling ───────────────────────────────────────────────────
-- level 1 = the original bank, 2 and 3 = harder sets, 0 = words that
-- exist only on someone's personal list (from their own essays).
ALTER TABLE spelling_words ADD COLUMN IF NOT EXISTS level smallint NOT NULL DEFAULT 1;
ALTER TABLE spelling_word_scores ADD COLUMN IF NOT EXISTS misses integer NOT NULL DEFAULT 0;
ALTER TABLE spelling_word_scores ADD COLUMN IF NOT EXISTS next_review_at timestamptz;

CREATE TABLE IF NOT EXISTS spelling_personal (
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  word_id  uuid NOT NULL REFERENCES spelling_words(id) ON DELETE CASCADE,
  added_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, word_id)
);

-- ── Math: what each learner knows, fact by fact ────────────────
CREATE TABLE IF NOT EXISTS math_fact_stats (
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  op         text NOT NULL CHECK (op IN ('mul','div','add','sub')),
  a          integer NOT NULL,
  b          integer NOT NULL,
  attempts   integer NOT NULL DEFAULT 0,
  correct    integer NOT NULL DEFAULT 0,
  streak     integer NOT NULL DEFAULT 0,
  avg_ms     integer,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, op, a, b)
);

-- ── Essays: draft → revising → graded and published ────────────
ALTER TABLE essays DROP CONSTRAINT IF EXISTS essays_status_check;
ALTER TABLE essays ADD CONSTRAINT essays_status_check
  CHECK (status IN ('draft','grading','revising','graded'));
ALTER TABLE essays ADD COLUMN IF NOT EXISTS revision jsonb;
ALTER TABLE essays ADD COLUMN IF NOT EXISTS first_score integer;
ALTER TABLE essays ADD COLUMN IF NOT EXISTS published_at timestamptz;
ALTER TABLE essays ADD COLUMN IF NOT EXISTS picture text;
ALTER TABLE essays ADD COLUMN IF NOT EXISTS picture_caption text NOT NULL DEFAULT '';

-- ── Spanish: mission jobs, stars, the line they can borrow ─────
ALTER TABLE spanish_sessions ADD COLUMN IF NOT EXISTS live jsonb NOT NULL DEFAULT '{}'::jsonb;
-- Short missions and makeup days need room; the monthly audio cap still
-- bounds the spend.
ALTER TABLE spanish_profiles ALTER COLUMN daily_session_cap SET DEFAULT 10;
UPDATE spanish_profiles SET daily_session_cap = 10 WHERE daily_session_cap = 4;

-- ── Registry ───────────────────────────────────────────────────
UPDATE tools SET name = 'Spelling Arcade', tagline = 'One word list, three games',
       description = 'Spell your words, then play: defend Earth, run a space diner, or raise a crew of pets.',
       url = 'https://darthkylej.github.io/cluff-learning/spelling.html' WHERE slug = 'spelling-drill';
UPDATE tools SET tagline = 'Race through worlds, turn your facts gold',
       description = 'An adventure run through strange planets. It learns which facts are hard for you and helps you master them.'
 WHERE slug = 'math-facts';
UPDATE tools SET name = 'Spanish Coach', tagline = 'Pick a mission and talk',
       description = 'Choose an adventure and talk your way through it in Spanish.' WHERE slug = 'spanish-tutor';
UPDATE tools SET tagline = 'Write it, revise it, publish it',
       description = 'Write a draft, fix your spelling, polish it, and see it in the family newspaper.' WHERE slug = 'essay-coach';

-- ── The Cluff family's own targets (set 2026-11-20) ────────────
INSERT INTO goal_settings (family_id)
SELECT DISTINCT fm.family_id FROM family_members fm JOIN users u ON u.id = fm.user_id
 WHERE fm.role = 'learner' AND u.display_name IN ('Claire','Edmund','Estelle','Evan')
ON CONFLICT DO NOTHING;
INSERT INTO learner_targets (user_id, tool_slug, minutes)
SELECT u.id, t.slug, 10
  FROM users u
  JOIN family_members fm ON fm.user_id = u.id AND fm.role = 'learner'
  JOIN (VALUES ('Claire','spanish-tutor'), ('Claire','essay-coach'), ('Claire','math-facts'),
               ('Edmund','spanish-tutor'), ('Edmund','essay-coach'), ('Edmund','math-facts'), ('Edmund','spelling-drill'),
               ('Estelle','spanish-tutor'),('Estelle','essay-coach'),('Estelle','math-facts'),('Estelle','spelling-drill'),
               ('Evan','spanish-tutor'),   ('Evan','essay-coach'),   ('Evan','spelling-drill')
       ) AS t(name, slug) ON t.name = u.display_name
ON CONFLICT DO NOTHING;

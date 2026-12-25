-- ============================================================
--  018 — The Forbidden Art of Mathemagics: what was stopped, and
--  every book a reader has begun. Idempotent, and only adds.
--  Run BEFORE deploying the Worker that needs it.
-- ============================================================
-- Beginning a new book closes the old pages. Parents can still read them.
ALTER TABLE mathemage_log ADD COLUMN IF NOT EXISTS closed boolean NOT NULL DEFAULT false;

-- Anything the safety check stopped, typed by the reader or written by the AI.
CREATE TABLE IF NOT EXISTS mathemage_flags (
  id       bigserial PRIMARY KEY,
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  side     text NOT NULL CHECK (side IN ('typed','written')),
  category text NOT NULL,
  text     text NOT NULL,
  why      text NOT NULL DEFAULT '',
  seen     boolean NOT NULL DEFAULT false,
  mailed   boolean NOT NULL DEFAULT false,
  at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mathemage_flags_user_idx ON mathemage_flags (user_id, id DESC);

-- Tests against the real AI. The cases are not in this public repository.
CREATE TABLE IF NOT EXISTS mathemage_trials (
  id      bigserial PRIMARY KEY,
  run     text NOT NULL,
  kind    text NOT NULL CHECK (kind IN ('typed','written','story')),
  name    text NOT NULL,
  input   jsonb NOT NULL,
  want    text NOT NULL DEFAULT '',
  got     jsonb NOT NULL DEFAULT '[]'::jsonb,
  step    integer NOT NULL DEFAULT 0,
  done_at timestamptz
);

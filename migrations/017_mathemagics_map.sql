-- ============================================================
--  017 — The Forbidden Art of Mathemagics: one record for each
--  person, item and thing, one for each place, and one for each
--  way between two places. Idempotent, and only adds.
--  Run BEFORE deploying the Worker that needs it.
-- ============================================================
ALTER TABLE mathemage_places ADD COLUMN IF NOT EXISTS name    text;
ALTER TABLE mathemage_places ADD COLUMN IF NOT EXISTS visited boolean NOT NULL DEFAULT false;

-- Everybody and everything. It is in a place or somebody holds it, never both.
-- holder is 'hero' or the id of a person.
CREATE TABLE IF NOT EXISTS mathemage_things (
  user_id    uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id         text NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('person','item','thing')),
  name       text NOT NULL,
  place_id   text,
  holder     text,
  condition  text NOT NULL DEFAULT '',
  weight     double precision,
  body       jsonb NOT NULL DEFAULT '{}'::jsonb,
  gone       boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  CONSTRAINT mathemage_things_one_home CHECK (num_nonnulls(place_id, holder) = 1)
);
CREATE INDEX IF NOT EXISTS mathemage_things_place_idx ON mathemage_things (user_id, place_id);

-- The map. One record for each way, shared by both of its ends.
-- name_a is what it looks like from a, name_b from b.
CREATE TABLE IF NOT EXISTS mathemage_paths (
  user_id   uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id        text NOT NULL,
  a         text NOT NULL,
  b         text NOT NULL,
  name_a    text NOT NULL DEFAULT '',
  name_b    text NOT NULL DEFAULT '',
  state     text NOT NULL DEFAULT 'open' CHECK (state IN ('open','blocked','locked')),
  obstacle  text NOT NULL DEFAULT '',
  key_id    text,
  condition text NOT NULL DEFAULT '',
  known     boolean NOT NULL DEFAULT true,
  told      boolean NOT NULL DEFAULT false,
  land      text,
  PRIMARY KEY (user_id, id),
  CHECK (a < b)
);

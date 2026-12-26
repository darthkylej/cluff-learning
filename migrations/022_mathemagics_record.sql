-- ============================================================
--  022 — The Forbidden Art of Mathemagics: one record for every
--  person, group, place and thing (entities), what is true or
--  happened (facts), what a fact means to somebody and how much
--  it matters now (fact links), and what is under way (in motion).
--  Idempotent, and only adds. Run BEFORE deploying the Worker.
-- ============================================================
CREATE TABLE IF NOT EXISTS mathemage_entities (
  user_id        uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id             text NOT NULL,
  kind           text NOT NULL CHECK (kind IN ('person','group','place','thing')),
  is_hero        boolean NOT NULL DEFAULT false,
  name           text NOT NULL,
  aliases        jsonb NOT NULL DEFAULT '[]'::jsonb,          -- every other name the story has used
  description    text NOT NULL DEFAULT '',                    -- what does not change
  wants          text NOT NULL DEFAULT '',
  abilities      text NOT NULL DEFAULT '',
  loyal_to_id    text,
  health         text CHECK (health IN ('ok','hurt','out','dead')),   -- people and groups only
  member_count   integer,
  part_of_id     text,                                        -- a captain's group, a room's building
  location_id    text,
  held_by_id     text,                                        -- 'hero' or the id of a person. Never both this and location_id
  mass_kg        double precision,
  height_m       double precision,
  speed_m_s      double precision,
  visited        boolean NOT NULL DEFAULT false,              -- places only
  status         text NOT NULL DEFAULT 'active' CHECK (status IN ('active','provisional','merged','gone')),
  merged_into_id text,
  from_page      bigint NOT NULL DEFAULT 0,
  body           jsonb NOT NULL DEFAULT '{}'::jsonb,          -- how it is drawn, moods, numbers the rules need
  updated_at     timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, id),
  CONSTRAINT mathemage_entities_one_home CHECK (num_nonnulls(location_id, held_by_id) <= 1)
);
CREATE INDEX IF NOT EXISTS mathemage_entities_place_idx ON mathemage_entities (user_id, location_id);

-- The words of a fact never change. When things change, a new fact replaces it.
CREATE TABLE IF NOT EXISTS mathemage_facts (
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id               text NOT NULL,
  statement        text NOT NULL,
  fact_type        text NOT NULL CHECK (fact_type IN ('event','condition')),
  status           text NOT NULL DEFAULT 'live' CHECK (status IN ('live','settled','history')),
  happened_turn    integer NOT NULL DEFAULT 0,
  check_again_turn integer,                                   -- null: true until something changes it
  ended_turn       integer,
  replaced_by_id   text,
  is_secret        boolean NOT NULL DEFAULT false,            -- for the director only
  from_page        bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, id)
);

-- Importance now = start_importance - decay_per_turn x (turn now - since_turn). Worked out, never saved.
CREATE TABLE IF NOT EXISTS mathemage_fact_links (
  user_id          uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  entity_id        text NOT NULL,
  fact_id          text NOT NULL,
  meaning          text NOT NULL DEFAULT '',
  is_core          boolean NOT NULL DEFAULT false,
  start_importance real NOT NULL DEFAULT 5,
  decay_per_turn   real NOT NULL DEFAULT 0,
  since_turn       integer NOT NULL DEFAULT 0,
  toward_id        text,
  trust            smallint NOT NULL DEFAULT 0 CHECK (trust BETWEEN -10 AND 10),
  affection        smallint NOT NULL DEFAULT 0 CHECK (affection BETWEEN -10 AND 10),
  respect          smallint NOT NULL DEFAULT 0 CHECK (respect BETWEEN -10 AND 10),
  fear             smallint NOT NULL DEFAULT 0 CHECK (fear BETWEEN -10 AND 10),
  debt             smallint NOT NULL DEFAULT 0 CHECK (debt BETWEEN -10 AND 10),
  from_page        bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, entity_id, fact_id),
  CHECK (NOT is_core OR decay_per_turn = 0)
);
CREATE INDEX IF NOT EXISTS mathemage_fact_links_fact_idx ON mathemage_fact_links (user_id, fact_id);

CREATE TABLE IF NOT EXISTS mathemage_in_motion (
  user_id     uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id          text NOT NULL,
  what        text NOT NULL,
  location_id text,
  stage       text NOT NULL DEFAULT '',
  due_turn    integer NOT NULL,
  ends_when   text NOT NULL,                                  -- required, so nothing hangs around forever
  set_by      text NOT NULL CHECK (set_by IN ('rules','director','story')),
  status      text NOT NULL DEFAULT 'running' CHECK (status IN ('running','happened','stopped')),
  from_page   bigint NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, id)
);
-- Who and what was in the scene on that page.
ALTER TABLE mathemage_log ADD COLUMN IF NOT EXISTS entity_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE mathemage_usage ADD COLUMN IF NOT EXISTS tokens jsonb;        -- { in, out, read, write }, to see where the cost comes from

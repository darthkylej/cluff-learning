-- ============================================================
--  015 — The Forbidden Art of Mathemagics. Idempotent.
--  Run BEFORE deploying the Worker that needs it.
--
--  The story itself (places, people, opening, secrets) is not in
--  this public repository. It is loaded into mathemage_lore by hand.
-- ============================================================
CREATE TABLE IF NOT EXISTS mathemage_lore (
  key        text PRIMARY KEY,
  body       jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mathemage_worlds (
  user_id      uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  state        jsonb NOT NULL,
  checkpoint   jsonb,
  summary      text NOT NULL DEFAULT '',
  summary_upto bigint NOT NULL DEFAULT 0,
  busy_until   timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS mathemage_places (
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  id      text NOT NULL,
  body    jsonb NOT NULL,
  PRIMARY KEY (user_id, id)
);
-- Every page, so a parent can read all of it. void = undone by a death.
CREATE TABLE IF NOT EXISTS mathemage_log (
  id      bigserial PRIMARY KEY,
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  who     text NOT NULL CHECK (who IN ('hero','story')),
  text    text NOT NULL,
  void    boolean NOT NULL DEFAULT false,
  at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mathemage_log_user_idx ON mathemage_log (user_id, id DESC);
CREATE TABLE IF NOT EXISTS mathemage_usage (
  id       bigserial PRIMARY KEY,
  user_id  uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job      text NOT NULL,
  cost     numeric(12,8) NOT NULL DEFAULT 0,
  first_ms integer,
  total_ms integer,
  at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS mathemage_usage_at_idx ON mathemage_usage (at);

-- A third audience: only the admin sees it.
ALTER TABLE tools DROP CONSTRAINT IF EXISTS tools_audience_check;
ALTER TABLE tools ADD CONSTRAINT tools_audience_check CHECK (audience IN ('all','parents','admin'));

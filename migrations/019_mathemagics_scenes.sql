-- ============================================================
--  019 — The Forbidden Art of Mathemagics: where each way out
--  stands in the picture, seen from each of its ends. Things and
--  people keep their own spot in mathemage_things.body.
--  Idempotent, and only adds. Run BEFORE deploying the Worker.
-- ============================================================
ALTER TABLE mathemage_paths ADD COLUMN IF NOT EXISTS look jsonb NOT NULL DEFAULT '{}'::jsonb;

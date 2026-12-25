-- ============================================================
--  020 — The Forbidden Art of Mathemagics: take back the last
--  turn when the storyteller misread it. The world as it was
--  just before that turn. Idempotent, and only adds.
--  Run BEFORE deploying the Worker that needs it.
-- ============================================================
ALTER TABLE mathemage_worlds ADD COLUMN IF NOT EXISTS undo jsonb;

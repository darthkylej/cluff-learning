-- ============================================================
--  015 — Hero voices for Quill and Blade. Idempotent.
--  The clips are published encrypted. This key opens them, and
--  the API gives it only to signed-in members of the family.
--  Set the key by hand. It never goes in this repo.
-- ============================================================
ALTER TABLE families ADD COLUMN IF NOT EXISTS voice_key text;

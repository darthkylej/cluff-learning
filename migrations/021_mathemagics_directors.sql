-- The directors' plan sits beside the world, so a turn being saved never overwrites it.
ALTER TABLE mathemage_worlds ADD COLUMN IF NOT EXISTS plan jsonb;
ALTER TABLE mathemage_worlds ADD COLUMN IF NOT EXISTS directing timestamptz;   -- one director at a time
ALTER TABLE mathemage_trials DROP CONSTRAINT IF EXISTS mathemage_trials_kind_check;
ALTER TABLE mathemage_trials ADD CONSTRAINT mathemage_trials_kind_check CHECK (kind IN ('typed','written','story','direct'));

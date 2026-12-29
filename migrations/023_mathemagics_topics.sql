-- What each reader practices in their spells, set on the parent page.
CREATE TABLE IF NOT EXISTS mathemage_math (user_id uuid PRIMARY KEY, topics jsonb NOT NULL DEFAULT '["arithmetic"]', updated_at timestamptz NOT NULL DEFAULT now());

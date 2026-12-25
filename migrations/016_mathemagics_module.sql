-- ============================================================
--  016 — Puts The Forbidden Art of Mathemagics on the Bridge.
--  Run AFTER the Worker from 015 is live: an older Worker does not
--  know the 'admin' audience and would show it to everybody.
--  To open it to everyone later: audience = 'all', and let
--  learners through in server/mathemagics.js.
-- ============================================================
INSERT INTO tools (slug, name, tagline, description, glyph, accent, status, url, sort_order, audience) VALUES
  ('mathemagics', 'The Forbidden Art of Mathemagics', 'An adventure nobody has written yet',
   'Locked in the king''s dungeon for a crime you do not understand. Say anything, try anything, and be quick with your numbers.',
   '∞', 'amber', 'beta', 'https://darthkylej.github.io/cluff-learning/games/mathemagics.html', 26, 'admin')
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, tagline = EXCLUDED.tagline, description = EXCLUDED.description, glyph = EXCLUDED.glyph,
  accent = EXCLUDED.accent, status = EXCLUDED.status, url = EXCLUDED.url, sort_order = EXCLUDED.sort_order, audience = EXCLUDED.audience;

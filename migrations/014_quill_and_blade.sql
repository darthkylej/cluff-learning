-- ============================================================
--  014 — Quill and Blade, the typing adventure. Idempotent.
--  Turns the typing-trainer module on and gives each kid a
--  10-minute daily typing goal.
-- ============================================================
UPDATE tools SET name = 'Quill and Blade', tagline = 'A typing adventure in 108 chapters', status = 'online',
       description = 'Type what your hero does. Fast, clean typing wins sword fights, crosses rivers, and lights the nine lanterns.',
       url = 'https://darthkylej.github.io/cluff-learning/games/quill-and-blade.html', sort_order = 28
 WHERE slug = 'typing-trainer';

INSERT INTO learner_targets (user_id, tool_slug, minutes)
SELECT u.id, 'typing-trainer', 10
  FROM users u JOIN family_members fm ON fm.user_id = u.id AND fm.role = 'learner'
 WHERE u.display_name IN ('Claire', 'Edmund', 'Estelle', 'Evan')
ON CONFLICT DO NOTHING;

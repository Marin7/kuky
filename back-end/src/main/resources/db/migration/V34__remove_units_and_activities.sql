-- Units and page activities are removed entirely (no activities exist in production).
-- A unit's own PDF is kept as an ordinary, unshared presentation so no uploaded file is lost;
-- the teacher can share or delete it from the Presentations tab.

-- 1) Page activities and everything hanging off them.
DROP TABLE activity_answer_options;
DROP TABLE activity_answers;
DROP TABLE activity_question_options;
DROP TABLE activity_questions;
DROP TABLE activity_submissions;
DROP TABLE activities;

-- 2) Unit PDF page titles.
DROP TABLE unit_page_titles;

-- 3) Quizzes at the end of a unit become plain quizzes (assignees stay as they are).
DROP INDEX IF EXISTS quizzes_unit_idx;
ALTER TABLE quizzes
    DROP COLUMN unit_id,
    DROP COLUMN unit_position;

-- 4) Unit-owned PDFs become standalone presentations (a unit that never got its PDF leaves nothing).
DELETE FROM presentations p
WHERE p.unit_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM presentation_files f WHERE f.presentation_id = p.id);
DROP INDEX IF EXISTS presentations_unit_owned_unique;
DROP INDEX IF EXISTS presentations_unit_idx;
ALTER TABLE presentations DROP COLUMN unit_id;

-- Page counts were only recorded for unit PDFs.
ALTER TABLE presentation_files DROP COLUMN page_count;

-- 5) Units themselves.
DROP TABLE unit_assignments;
DROP TABLE units;

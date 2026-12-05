-- Spec 071: a TRUE_FALSE block is a top-level, childless activity where the visitor picks Verdadero or
-- Falso. Content is {prompt, correct, explanation}; the server checks the choice and the public lesson
-- response never carries `correct` or the explanation. No new table or column: this only widens the
-- type check and keeps the block out of groups and activities.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE'));

-- Groups, activities, fill-in and true/false activities are always top level.
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE') OR parent_block_id IS NULL);

-- Spec 070: a FILL_ANSWER block is a top-level, childless activity where the visitor types the
-- answer. Content is {prompt, answers, explanation}; the server checks what the visitor typed and the
-- public lesson response never carries the accepted answers. No new table or column: this only widens
-- the type check and keeps the block out of groups and activities.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER'));

-- Groups, activities and fill-in activities are always top level.
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER') OR parent_block_id IS NULL);

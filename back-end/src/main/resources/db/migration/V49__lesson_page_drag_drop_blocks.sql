-- Spec 072: a DRAG_DROP block is a top-level, childless activity where the visitor drags word chips into
-- the blanks of a text. Content is {prompt, bank:[{id,label}], blanks:[{correctBankIds}], explanation}
-- (homework's canonical drag-and-drop shape); the server checks the placements and the public lesson
-- response never carries `blanks` or the explanation. No new table or column: this only widens the
-- type check and keeps the block out of groups and activities.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE',
                    'DRAG_DROP'));

-- Groups, activities, fill-in, true/false and drag-and-drop activities are always top level.
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE', 'DRAG_DROP')
           OR parent_block_id IS NULL);

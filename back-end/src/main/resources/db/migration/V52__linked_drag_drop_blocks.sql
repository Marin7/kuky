-- Spec 075: a DRAG_DROP_LINKED block is a top-level, childless activity that links existing BUTTON blocks
-- (draggable items) and existing TEXT_INPUT blocks (drop targets) of the same page through its content
-- {prompt, explanation, itemIds, targets:[{id, acceptedIds}]}. No new table or column: this only widens the
-- type check and keeps the block out of groups.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE',
                    'DRAG_DROP', 'DRAG_DROP_LINKED'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE', 'DRAG_DROP', 'DRAG_DROP_LINKED')
           OR parent_block_id IS NULL);

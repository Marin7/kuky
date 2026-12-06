-- Self-contained DRAG_DROP lesson blocks (own chips and blanks, incl. the pictures layout) are gone: every
-- drag-and-drop activity is now a DRAG_DROP_LINKED one that links existing BUTTON / TEXT_INPUT blocks.
-- Fails loudly (rather than silently dropping teacher content) if any such block still exists.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM lesson_page_blocks WHERE type = 'DRAG_DROP') THEN
        RAISE EXCEPTION 'lesson_page_blocks still contains DRAG_DROP blocks; remove them before migrating';
    END IF;
END $$;

ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE',
                    'DRAG_DROP_LINKED'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'TRUE_FALSE', 'DRAG_DROP_LINKED')
           OR parent_block_id IS NULL);

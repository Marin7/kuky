-- TRUE_FALSE lesson blocks (self-contained statement + correct value) are gone: a true/false question is now an
-- ACTIVITY linking a "Verdadero" and a "Falso" BUTTON block, one marked correct.
-- Fails loudly (rather than silently dropping teacher content) if any such block still exists.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM lesson_page_blocks WHERE type = 'TRUE_FALSE') THEN
        RAISE EXCEPTION 'lesson_page_blocks still contains TRUE_FALSE blocks; remove them before migrating';
    END IF;
END $$;

ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER',
                    'DRAG_DROP_LINKED'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'DRAG_DROP_LINKED')
           OR parent_block_id IS NULL);

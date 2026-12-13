-- FIND_ERRORS lesson blocks (spec 089): a top-level, childless activity that links existing BUTTON/TEXT/IMAGE
-- blocks of the page as its items and marks each one wrong or correct (with an optional correction); learners
-- click the blocks they think are wrong. The links, marks and corrections live in `content`.
-- No new column or table, no data change; lesson_page_published_blocks has no type check (V58).
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER',
                    'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'FLIP_CARD', 'SORT', 'CLASSIFY',
                    'FIND_ERRORS'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'SORT',
                        'CLASSIFY', 'FIND_ERRORS')
           OR parent_block_id IS NULL);

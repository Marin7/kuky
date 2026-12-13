-- CLASSIFY lesson blocks (spec 087): a top-level, childless activity that links existing GROUP blocks of the
-- page as its categories and existing BUTTON/TEXT/IMAGE blocks as its items, each item assigned to one
-- category; learners drag the items into the groups. The links and the assignments live in `content`.
-- No new column or table, no data change; lesson_page_published_blocks has no type check (V58).
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER',
                    'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'FLIP_CARD', 'SORT', 'CLASSIFY'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'SORT',
                        'CLASSIFY')
           OR parent_block_id IS NULL);

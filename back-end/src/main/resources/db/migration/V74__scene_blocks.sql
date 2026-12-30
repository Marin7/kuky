-- SCENE lesson blocks (spec 099): a top-level, childless activity in which the learner talks in person with Paula,
-- Martin or Chica. Like a CHAT (V73) it links no other blocks and keeps the whole conversation, its clip ids
-- included, in `content`; it has a `character` where a chat has a `contact`.
-- No new column or table, no data change; lesson_page_published_blocks has no type check (V58).
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER',
                    'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'FLIP_CARD', 'SORT', 'CLASSIFY',
                    'FIND_ERRORS', 'CHAT', 'SCENE'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'SORT',
                        'CLASSIFY', 'FIND_ERRORS', 'CHAT', 'SCENE')
           OR parent_block_id IS NULL);

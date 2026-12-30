-- CHAT lesson blocks (spec 098): a top-level, childless activity that looks like a phone chat. It links no other
-- blocks: the whole conversation (contact, messages, expected replies) lives in `content`.
-- Its audio messages keep their clip ids in `content` too, because `audio_id` holds a single clip: there is no FK,
-- so the application counts those uses and locks the clip when it is attached or deleted.
-- No new column or table, no data change; lesson_page_published_blocks has no type check (V58).
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER',
                    'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'FLIP_CARD', 'SORT', 'CLASSIFY',
                    'FIND_ERRORS', 'CHAT'));

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY', 'FILL_ANSWER', 'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'SORT',
                        'CLASSIFY', 'FIND_ERRORS', 'CHAT')
           OR parent_block_id IS NULL);

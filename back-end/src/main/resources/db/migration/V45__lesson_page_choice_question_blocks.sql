-- A page block can now be a CHOICE_QUESTION: a question with 2-4 options, one marked correct and an
-- optional explanation (spec 069). Content lives in the existing JSONB column; the public lesson
-- response omits the correct option and the explanation (PageBlock.publicContent), which a
-- dedicated public endpoint checks on demand. No new table or column.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'CHOICE_QUESTION'));

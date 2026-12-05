-- A page block can now also be a TEXT_INPUT: a labelled single-line box visitors can type into.
-- Its content is {label} in the existing JSONB column; no new table or column. The V40
-- image_ref_check already keeps image_id NULL for every non-IMAGE block.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT'));

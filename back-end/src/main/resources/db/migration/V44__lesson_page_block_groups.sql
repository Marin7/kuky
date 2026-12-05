-- A page block can now be a GROUP: a top-level container holding up to 4 other blocks, stacked
-- vertically (spec 068). Children stay rows of this table and point at their group through
-- parent_block_id; deleting the group deletes them (cascade). Top-level blocks keep their
-- display_order / row_index among top-level blocks only; children number display_order 0..k-1
-- within their group (row_index 0, ignored). The "max 4 children", "parent is a GROUP of the same
-- page" and the 30-block page limit are enforced by the application under the page-row lock.
-- Every existing row keeps parent_block_id NULL, so existing pages are unchanged.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP'));

ALTER TABLE lesson_page_blocks
    ADD COLUMN parent_block_id UUID REFERENCES lesson_page_blocks (id) ON DELETE CASCADE;

-- Groups never nest.
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type <> 'GROUP' OR parent_block_id IS NULL);

CREATE INDEX lesson_page_blocks_parent_idx ON lesson_page_blocks (parent_block_id, display_order);

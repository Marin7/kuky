-- Blocks of a lesson page are now arranged in rows of 1..3 (spec 065). row_index is the row
-- number, contiguous 0..r-1 per page and non-decreasing along display_order (the row-major
-- reading order); the app keeps both invariants under the page-row lock. Every pre-existing
-- block becomes its own row, so existing pages render exactly as before.
ALTER TABLE lesson_page_blocks ADD COLUMN row_index INT;
UPDATE lesson_page_blocks SET row_index = display_order;
ALTER TABLE lesson_page_blocks ALTER COLUMN row_index SET NOT NULL;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_row_index_check CHECK (row_index >= 0);

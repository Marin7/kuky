-- Page content blocks: an ordered vertical stack (0..30 per lesson page, limit enforced by the
-- application) of typed blocks. Only the TEXT type exists today; its content is a normalized
-- rich-text document (JSON). Later block types (images, buttons) add a value to the type check
-- and a validator, not a new table. Blocks are meaningless without their page, so they cascade
-- when the page (or its lesson) is deleted; moving a lesson only changes lessons.unit_id and
-- leaves pages and blocks untouched. display_order is kept contiguous (0..n-1) per page by the
-- application; deliberately no unique constraint on it.
CREATE TABLE lesson_page_blocks (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_page_id UUID        NOT NULL REFERENCES lesson_pages (id) ON DELETE CASCADE,
    type           VARCHAR(20) NOT NULL,
    content        JSONB       NOT NULL,
    display_order  INT         NOT NULL,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT lesson_page_blocks_type_check CHECK (type IN ('TEXT'))
);

CREATE INDEX lesson_page_blocks_page_order_idx ON lesson_page_blocks (lesson_page_id, display_order);

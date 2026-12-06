-- Spec 079: draft and publish for lesson pages.
-- The existing lesson_pages.title/description and lesson_page_blocks become the teacher's DRAFT.
-- The version visitors see is a copy: published_title/published_description on the page and the
-- mirror table lesson_page_published_blocks (same columns, SAME block ids, so activity links stay
-- valid). published_at IS NULL means the page has never been published (Borrador) and is invisible
-- to visitors; has_unpublished_changes is set by every draft edit and cleared by publish/discard.

ALTER TABLE lesson_pages
    ADD COLUMN published_title         VARCHAR(100),
    ADD COLUMN published_description   VARCHAR(300),
    ADD COLUMN published_at            TIMESTAMPTZ,
    ADD COLUMN has_unpublished_changes BOOLEAN NOT NULL DEFAULT false;

-- Every page that exists today is published as it is, so visitors see no change on release day.
UPDATE lesson_pages
   SET published_title = title,
       published_description = description,
       published_at = now();

ALTER TABLE lesson_pages
    ADD CONSTRAINT lesson_pages_published_title_check
        CHECK (published_at IS NULL OR published_title IS NOT NULL);

-- Rows are only ever written by publish (a copy of validated draft rows) and read by public paths
-- and discard, so there is deliberately no type CHECK here (it would need widening with every new
-- block type). The image FK is RESTRICT so a library image used by a published page stays undeletable.
CREATE TABLE lesson_page_published_blocks (
    id              UUID        PRIMARY KEY,
    lesson_page_id  UUID        NOT NULL REFERENCES lesson_pages (id) ON DELETE CASCADE,
    parent_block_id UUID        REFERENCES lesson_page_published_blocks (id) ON DELETE CASCADE,
    type            VARCHAR(20) NOT NULL,
    content         JSONB       NOT NULL,
    image_id        UUID        REFERENCES lesson_images (id) ON DELETE RESTRICT,
    display_order   INT         NOT NULL,
    row_index       INT         NOT NULL,
    created_at      TIMESTAMPTZ NOT NULL,
    updated_at      TIMESTAMPTZ NOT NULL
);

CREATE INDEX lesson_page_published_blocks_page_idx
    ON lesson_page_published_blocks (lesson_page_id, display_order);
CREATE INDEX lesson_page_published_blocks_parent_idx
    ON lesson_page_published_blocks (parent_block_id, display_order);
CREATE INDEX lesson_page_published_blocks_image_idx
    ON lesson_page_published_blocks (image_id) WHERE image_id IS NOT NULL;

INSERT INTO lesson_page_published_blocks (id, lesson_page_id, parent_block_id, type, content, image_id,
                                          display_order, row_index, created_at, updated_at)
SELECT id, lesson_page_id, parent_block_id, type, content, image_id,
       display_order, row_index, created_at, updated_at
  FROM lesson_page_blocks;

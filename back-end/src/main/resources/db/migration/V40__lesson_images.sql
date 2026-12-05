-- Shared image library for lesson pages. Bytes live in the database (BYTEA) so they are covered
-- by its backups. `version` is bumped whenever the file is replaced; public URLs carry it so
-- browsers can cache images forever and still never show a stale one. The list queries never
-- select `data`.
CREATE TABLE lesson_images (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    file_name    VARCHAR(255) NOT NULL,
    content_type VARCHAR(20)  NOT NULL,
    byte_size    INT          NOT NULL,
    data         BYTEA        NOT NULL,
    version      INT          NOT NULL DEFAULT 1,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT lesson_images_type_check
        CHECK (content_type IN ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
    CONSTRAINT lesson_images_size_check CHECK (byte_size BETWEEN 1 AND 5242880)
);

CREATE INDEX lesson_images_created_idx ON lesson_images (created_at DESC);

-- An IMAGE block references one library image. RESTRICT: an image in use cannot be deleted, and
-- a block can never silently lose its picture. The block's own content keeps only alt/caption.
ALTER TABLE lesson_page_blocks
    ADD COLUMN image_id UUID REFERENCES lesson_images (id) ON DELETE RESTRICT;

ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check CHECK (type IN ('TEXT', 'IMAGE'));
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_image_ref_check CHECK ((type = 'IMAGE') = (image_id IS NOT NULL));

CREATE INDEX lesson_page_blocks_image_idx ON lesson_page_blocks (image_id) WHERE image_id IS NOT NULL;

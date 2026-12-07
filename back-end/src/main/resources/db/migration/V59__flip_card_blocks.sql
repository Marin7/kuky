-- FLIP_CARD lesson blocks (spec 080): an interactive card the learner turns around. The front is a built-in
-- icon or a library picture, the back a short plain text or a library picture. A card may sit at the top
-- level or inside a group (it is a leaf block), so the no-nesting check is unchanged.
-- Card pictures are FK columns (not ids inside `content`) so a library image used by a card in the draft
-- or the published version of a page cannot be deleted (ON DELETE RESTRICT), exactly like IMAGE blocks.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY', 'FILL_ANSWER',
                    'DRAG_DROP_LINKED', 'MULTI_BLANK', 'MATCHING', 'FLIP_CARD'));

ALTER TABLE lesson_page_blocks
    ADD COLUMN front_image_id UUID REFERENCES lesson_images (id) ON DELETE RESTRICT,
    ADD COLUMN back_image_id  UUID REFERENCES lesson_images (id) ON DELETE RESTRICT;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_card_images_check
    CHECK (type = 'FLIP_CARD' OR (front_image_id IS NULL AND back_image_id IS NULL));

ALTER TABLE lesson_page_published_blocks
    ADD COLUMN front_image_id UUID REFERENCES lesson_images (id) ON DELETE RESTRICT,
    ADD COLUMN back_image_id  UUID REFERENCES lesson_images (id) ON DELETE RESTRICT;

CREATE INDEX lesson_page_blocks_front_image_idx
    ON lesson_page_blocks (front_image_id) WHERE front_image_id IS NOT NULL;
CREATE INDEX lesson_page_blocks_back_image_idx
    ON lesson_page_blocks (back_image_id) WHERE back_image_id IS NOT NULL;
CREATE INDEX lesson_page_published_blocks_front_image_idx
    ON lesson_page_published_blocks (front_image_id) WHERE front_image_id IS NOT NULL;
CREATE INDEX lesson_page_published_blocks_back_image_idx
    ON lesson_page_published_blocks (back_image_id) WHERE back_image_id IS NOT NULL;

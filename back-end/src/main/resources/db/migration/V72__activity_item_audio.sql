-- Audio on activity items (spec 097): texts, pictures and text boxes may carry a library clip too, played by
-- a separate sound icon. The audio_id columns, their FKs and their indexes exist since V60; only the draft
-- table limits which block types may use them.
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_audio_type_check;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_audio_type_check
    CHECK (audio_id IS NULL OR type IN ('BUTTON', 'FLIP_CARD', 'TEXT', 'IMAGE', 'TEXT_INPUT'));

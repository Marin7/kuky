-- Lesson page audio (spec 081): a shared library of audio clips that BUTTON and FLIP_CARD blocks can play.
-- Bytes live in the database (BYTEA), like `lesson_images`, so backups cover them; the type is sniffed
-- from the bytes by the application. `version` is bumped whenever the recording is replaced, and public
-- URLs carry it, so browsers can cache clips forever and still never play a stale one. List queries never
-- select `data`. `duration_ms` is measured by the teacher's browser and is display-only.
CREATE TABLE lesson_audio (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    name         VARCHAR(100) NOT NULL,
    file_name    VARCHAR(255) NOT NULL,
    content_type VARCHAR(20)  NOT NULL,
    byte_size    INT          NOT NULL,
    duration_ms  INT,
    data         BYTEA        NOT NULL,
    version      INT          NOT NULL DEFAULT 1,
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT lesson_audio_type_check
        CHECK (content_type IN ('audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav')),
    CONSTRAINT lesson_audio_size_check CHECK (byte_size BETWEEN 1 AND 10485760)
);

CREATE INDEX lesson_audio_created_idx ON lesson_audio (created_at DESC);

-- A block's clip is an FK column (not an id inside `content`) so a clip used by the draft or the published
-- version of any page cannot be deleted (ON DELETE RESTRICT), exactly like the picture columns.
ALTER TABLE lesson_page_blocks
    ADD COLUMN audio_id UUID REFERENCES lesson_audio (id) ON DELETE RESTRICT;

ALTER TABLE lesson_page_published_blocks
    ADD COLUMN audio_id UUID REFERENCES lesson_audio (id) ON DELETE RESTRICT;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_audio_type_check
    CHECK (audio_id IS NULL OR type IN ('BUTTON', 'FLIP_CARD'));

CREATE INDEX lesson_page_blocks_audio_idx
    ON lesson_page_blocks (audio_id) WHERE audio_id IS NOT NULL;
CREATE INDEX lesson_page_published_blocks_audio_idx
    ON lesson_page_published_blocks (audio_id) WHERE audio_id IS NOT NULL;

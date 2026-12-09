-- Page vocabulary (spec 084) replaces the whole-text translations of spec 082.
-- 1. The spec 082 translation columns are dropped: their data is discarded on purpose (spec 084 FR-018),
--    not migrated into vocabulary words.
-- 2. Each page gets an ordered list of up to 20 vocabulary words, as a JSONB array
--    [{"id","es","ro","en"}], in a draft/published pair like the page title/description: the draft is
--    edited by the teacher, `publishText`/`restoreText` copy it on Publicar / Descartar cambios.
--    Validity is enforced by the application (`Vocabulary.normalize`).
ALTER TABLE lesson_pages
    DROP COLUMN translations,
    DROP COLUMN published_translations,
    ADD COLUMN vocabulary           JSONB NOT NULL DEFAULT '[]',
    ADD COLUMN published_vocabulary JSONB NOT NULL DEFAULT '[]';

ALTER TABLE lesson_page_blocks DROP COLUMN translations;

ALTER TABLE lesson_page_published_blocks DROP COLUMN translations;

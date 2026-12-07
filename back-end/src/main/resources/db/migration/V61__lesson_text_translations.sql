-- Lesson text translations (spec 082): optional Romanian/English versions of a page's title and subtitle
-- and of the translatable texts of its blocks (text blocks, activity instructions/explanations, flip-card
-- label/back text). Shape: {"ro": {field: value}, "en": {...}}; NULL means no translation. Validity is
-- enforced by the application (`Translations.normalize`), like `content`. The published columns are copied
-- by publish/discard together with the rest of the page.
ALTER TABLE lesson_pages
    ADD COLUMN translations           JSONB,
    ADD COLUMN published_translations JSONB;

ALTER TABLE lesson_page_blocks ADD COLUMN translations JSONB;

ALTER TABLE lesson_page_published_blocks ADD COLUMN translations JSONB;

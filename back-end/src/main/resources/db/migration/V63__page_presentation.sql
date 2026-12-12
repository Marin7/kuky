-- Slide layout for lesson pages (spec 085).
-- Each page is presented either as today's scrolling page (FLOW) or as a fixed 16:9 slide scaled to
-- fit the screen (SLIDE). Called "presentation", not "layout": layout already means the arrangement
-- of blocks in rows and groups (spec 065).
-- Like the title/description (spec 079) and vocabulary (spec 084), it has a draft and a published
-- copy: `publishText` / `restoreText` copy it on Publicar / Descartar cambios. Every existing page
-- stays FLOW in both versions, so nothing changes for learners and no page changes status.
-- "Theory lessons are always FLOW" is enforced by the application (the kind lives on `lessons`).
ALTER TABLE lesson_pages
    ADD COLUMN presentation TEXT NOT NULL DEFAULT 'FLOW'
        CONSTRAINT lesson_pages_presentation_check CHECK (presentation IN ('FLOW', 'SLIDE')),
    ADD COLUMN published_presentation TEXT NOT NULL DEFAULT 'FLOW'
        CONSTRAINT lesson_pages_published_presentation_check
            CHECK (published_presentation IN ('FLOW', 'SLIDE'));

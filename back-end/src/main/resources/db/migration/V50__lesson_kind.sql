-- Lesson kind: REGULAR (multi-page, may hold activities) or THEORY (exactly one page of reading
-- content). Chosen at creation and never updated; existing lessons default to REGULAR.
ALTER TABLE lessons
    ADD COLUMN kind VARCHAR(10) NOT NULL DEFAULT 'REGULAR',
    ADD CONSTRAINT lessons_kind_valid CHECK (kind IN ('REGULAR', 'THEORY'));

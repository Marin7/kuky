-- Lesson pages: an ordered list (0..50 per lesson, limit enforced by the application) of pages,
-- each with a title and a short description. Pages are created by the teacher one at a time and
-- are meaningless without their lesson, so they cascade when the lesson is deleted; moving a
-- lesson to another unit only changes lessons.unit_id and leaves its pages untouched.
-- display_order is kept contiguous (0..n-1) per lesson by the application; deliberately no
-- unique constraint on it or on the title.
CREATE TABLE lesson_pages (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    lesson_id     UUID         NOT NULL REFERENCES lessons (id) ON DELETE CASCADE,
    title         VARCHAR(100) NOT NULL,
    description   VARCHAR(300) NOT NULL DEFAULT '',
    display_order INT          NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT lesson_pages_title_not_blank CHECK (length(btrim(title)) > 0)
);

CREATE INDEX lesson_pages_lesson_order_idx ON lesson_pages (lesson_id, display_order);

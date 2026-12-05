-- Lessons: an ordered list of teaching sessions inside each unit. A lesson's course is its
-- unit's course (no course_id here). Slides will reference lessons(id) in a later feature.
-- ON DELETE RESTRICT is the database-level guarantee that a unit with lessons cannot be deleted.
-- Titles are unique per unit, case-insensitively; display_order is kept contiguous (0..n-1)
-- by the application.
CREATE TABLE lessons (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    unit_id       UUID         NOT NULL REFERENCES units (id) ON DELETE RESTRICT,
    title         VARCHAR(100) NOT NULL,
    description   VARCHAR(300) NOT NULL,
    display_order INT          NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT lessons_title_not_blank CHECK (length(btrim(title)) > 0),
    CONSTRAINT lessons_description_not_blank CHECK (length(btrim(description)) > 0)
);

CREATE UNIQUE INDEX lessons_unit_title_unique ON lessons (unit_id, lower(title));
CREATE INDEX lessons_unit_order_idx ON lessons (unit_id, display_order);

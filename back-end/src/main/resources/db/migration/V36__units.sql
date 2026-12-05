-- Units: an ordered list of themed blocks inside each (fixed) course. Lessons and per-student
-- progress will reference units(id) in later features. Titles are unique per course,
-- case-insensitively; display_order is kept contiguous (0..n-1) by the application.
CREATE TABLE units (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    course_id     VARCHAR(8)   NOT NULL REFERENCES courses (id),
    title         VARCHAR(100) NOT NULL,
    description   VARCHAR(300) NOT NULL,
    display_order INT          NOT NULL,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    CONSTRAINT units_title_not_blank CHECK (length(btrim(title)) > 0),
    CONSTRAINT units_description_not_blank CHECK (length(btrim(description)) > 0)
);

CREATE UNIQUE INDEX units_course_title_unique ON units (course_id, lower(title));
CREATE INDEX units_course_order_idx ON units (course_id, display_order);

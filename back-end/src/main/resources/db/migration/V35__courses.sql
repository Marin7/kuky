-- Courses are a fixed set of CEFR levels (A1, A2, B1, B2). They are seeded here and are not
-- editable from the app; their icons ship with the front-end. Units will reference courses(id).
CREATE TABLE courses (
    id            VARCHAR(8) PRIMARY KEY,
    name          VARCHAR(40) NOT NULL,
    display_order INT         NOT NULL
);

INSERT INTO courses (id, name, display_order) VALUES
    ('a1', 'A1', 0),
    ('a2', 'A2', 1),
    ('b1', 'B1', 2),
    ('b2', 'B2', 3);

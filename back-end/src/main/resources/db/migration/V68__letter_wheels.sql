-- Spec 092: wheels of the game "La rueda de letras". The game's rules live in code
-- (LetterWheelRules); the teacher only supplies each wheel: an optional topic and 10–27 letters,
-- each with one word, its clue and whether the word starts with or contains the letter.
-- No rows are inserted: the live site starts empty. The dev-only sample wheel is in
-- db/dev/games_seed.sql (run by hand, never by Flyway).
CREATE TABLE letter_wheels (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic         TEXT        NOT NULL DEFAULT '' CHECK (char_length(topic) <= 60),
    -- [{letter, mode, word, clue}], alphabetical, always written already normalized by LetterWheelRules.
    letters       JSONB       NOT NULL
                  -- CASE, not AND: Postgres may evaluate jsonb_array_length first, which fails on a non-array.
                  CHECK (CASE WHEN jsonb_typeof(letters) = 'array'
                              THEN jsonb_array_length(letters) BETWEEN 10 AND 27
                              ELSE false END),
    display_order INT         NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Not unique: a move shifts positions with several updates; contiguity (0..n-1) is kept by the
-- application under an advisory lock.
CREATE INDEX letter_wheels_display_order_idx ON letter_wheels (display_order);

-- Spec 091: words of the game "Adivina la palabra". The game's rules live in code
-- (GuessWordRules); the teacher only supplies each word and its description.
-- No rows are inserted: the live site starts empty. The dev-only sample words are in
-- db/dev/games_seed.sql (run by hand, never by Flyway).
CREATE TABLE guess_word_words (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    word          TEXT        NOT NULL CHECK (char_length(word) BETWEEN 2 AND 30),
    description   TEXT        NOT NULL CHECK (char_length(description) BETWEEN 1 AND 300),
    display_order INT         NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    -- Words are stored normalized (upper-case), so this is "equal ignoring case".
    CONSTRAINT guess_word_words_word_unique UNIQUE (word)
);

-- Not unique: a move shifts positions with several updates; contiguity (0..n-1) is kept by the
-- application under an advisory lock.
CREATE INDEX guess_word_words_display_order_idx ON guess_word_words (display_order);

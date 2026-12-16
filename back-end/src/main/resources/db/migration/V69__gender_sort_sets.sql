-- Spec 093: word sets of the game "¿El o la?". The game's rules live in code (GenderSortRules);
-- the teacher only supplies each set: an optional topic and 10–60 nouns, each with the article it
-- takes (EL/LA), an optional hint and an optional note.
-- No rows are inserted: the live site starts empty. The dev-only sample set is in
-- db/dev/games_seed.sql (run by hand, never by Flyway).
CREATE TABLE gender_sort_sets (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic         TEXT        NOT NULL DEFAULT '' CHECK (char_length(topic) <= 60),
    -- [{id, word, article, hint, note}] in the teacher's order, always written already normalized
    -- by GenderSortRules.
    words         JSONB       NOT NULL
                  -- CASE, not AND: Postgres may evaluate jsonb_array_length first, which fails on a non-array.
                  CHECK (CASE WHEN jsonb_typeof(words) = 'array'
                              THEN jsonb_array_length(words) BETWEEN 10 AND 60
                              ELSE false END),
    display_order INT         NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Not unique: a move shifts positions with several updates; contiguity (0..n-1) is kept by the
-- application under an advisory lock.
CREATE INDEX gender_sort_sets_display_order_idx ON gender_sort_sets (display_order);

-- Spec 095: sets of the game "El intruso" (odd one out). The game's rules live in code
-- (OddOneOutRules); the teacher only supplies each set: an optional topic and 5–30 groups of four
-- items, one of them the intruder, with an optional explanation.
-- No rows are inserted: the live site starts empty. The dev-only sample set is in
-- db/dev/games_seed.sql (run by hand, never by Flyway).
CREATE TABLE odd_one_out_sets (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    topic         TEXT        NOT NULL DEFAULT '' CHECK (char_length(topic) <= 60),
    -- [{id, items:[{id, text} x4], intruderId, explanation}] in the teacher's order, always written
    -- already normalized by OddOneOutRules.
    groups        JSONB       NOT NULL
                  -- CASE, not AND: Postgres may evaluate jsonb_array_length first, which fails on a non-array.
                  CHECK (CASE WHEN jsonb_typeof(groups) = 'array'
                              THEN jsonb_array_length(groups) BETWEEN 5 AND 30
                              ELSE false END),
    display_order INT         NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Not unique: a move shifts positions with several updates; contiguity (0..n-1) is kept by the
-- application under an advisory lock.
CREATE INDEX odd_one_out_sets_display_order_idx ON odd_one_out_sets (display_order);

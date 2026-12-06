-- Spec 078: per-account course progress. One row per (account, lesson page) the account completed
-- with "Continuar". Insert-only (ON CONFLICT DO NOTHING); lesson/unit/course progress is counted
-- live from these rows over the current lesson_pages -> lessons -> units chain, never stored.
CREATE TABLE lesson_page_completions (
    user_id        UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    lesson_page_id UUID        NOT NULL REFERENCES lesson_pages (id) ON DELETE CASCADE,
    completed_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, lesson_page_id)
);

CREATE INDEX lesson_page_completions_page_idx ON lesson_page_completions (lesson_page_id);

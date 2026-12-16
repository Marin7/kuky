-- Spec 094: the "¿El o la?" table becomes the store of every two-box sorting kind ("choice sort").
-- Existing rows become GENDER sets, and each stored item's keys are renamed: word -> text,
-- article -> choice. V69 stays as it is (it is already deployed).
ALTER TABLE gender_sort_sets RENAME TO choice_sort_sets;
ALTER TABLE choice_sort_sets RENAME COLUMN words TO items;

-- Renaming a table renames none of its constraints (the pkey index follows its constraint).
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_pkey                   TO choice_sort_sets_pkey;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_topic_check            TO choice_sort_sets_topic_check;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_words_check            TO choice_sort_sets_items_check;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_id_not_null            TO choice_sort_sets_id_not_null;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_topic_not_null         TO choice_sort_sets_topic_not_null;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_words_not_null         TO choice_sort_sets_items_not_null;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_display_order_not_null TO choice_sort_sets_display_order_not_null;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_created_at_not_null    TO choice_sort_sets_created_at_not_null;
ALTER TABLE choice_sort_sets RENAME CONSTRAINT gender_sort_sets_updated_at_not_null    TO choice_sort_sets_updated_at_not_null;

ALTER TABLE choice_sort_sets ADD COLUMN kind TEXT NOT NULL DEFAULT 'GENDER';
ALTER TABLE choice_sort_sets ALTER COLUMN kind DROP DEFAULT;
ALTER TABLE choice_sort_sets ADD CONSTRAINT choice_sort_sets_kind_check CHECK (kind IN ('GENDER', 'SER_ESTAR'));

-- updated_at is deliberately left alone.
UPDATE choice_sort_sets s SET items = (
    SELECT jsonb_agg(jsonb_build_object('id', x.e -> 'id', 'text', x.e -> 'word', 'choice', x.e -> 'article',
                                        'hint', x.e -> 'hint', 'note', x.e -> 'note') ORDER BY x.o)
    FROM jsonb_array_elements(s.items) WITH ORDINALITY AS x(e, o));

-- Positions are contiguous (0..n-1) within each kind, kept by the application under a per-kind
-- advisory lock. Not unique: a move shifts positions with several updates.
DROP INDEX gender_sort_sets_display_order_idx;
CREATE INDEX choice_sort_sets_kind_order_idx ON choice_sort_sets (kind, display_order);

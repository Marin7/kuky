-- Spec 069 reworked: an ACTIVITY is a top-level container (like a GROUP) whose children are BUTTON
-- blocks, the answers. Its content is {prompt, explanation, correctButtonId}; the server checks
-- clicks and the public lesson response never carries the correct answer. It replaces the
-- short-lived CHOICE_QUESTION type (V45), whose rows are converted here: the question becomes the
-- activity and each option becomes a button child (label cut to the 40-character button limit).
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_type_check;
ALTER TABLE lesson_page_blocks DROP CONSTRAINT lesson_page_blocks_group_no_nesting_check;

DO $$
DECLARE
    q RECORD;
    i INT;
    option_text TEXT;
    child UUID;
    correct UUID;
BEGIN
    FOR q IN SELECT id, content, parent_block_id, lesson_page_id
             FROM lesson_page_blocks WHERE type = 'CHOICE_QUESTION' LOOP
        correct := NULL;
        -- An activity is always top level: a question that sat inside a group moves to the end.
        IF q.parent_block_id IS NOT NULL THEN
            UPDATE lesson_page_blocks SET parent_block_id = NULL,
                display_order = (SELECT COUNT(*) FROM lesson_page_blocks
                                 WHERE lesson_page_id = q.lesson_page_id AND parent_block_id IS NULL),
                row_index = (SELECT COALESCE(MAX(row_index) + 1, 0) FROM lesson_page_blocks
                             WHERE lesson_page_id = q.lesson_page_id AND parent_block_id IS NULL)
            WHERE id = q.id;
        END IF;
        FOR i IN 0 .. jsonb_array_length(q.content -> 'options') - 1 LOOP
            option_text := left(q.content -> 'options' ->> i, 40);
            INSERT INTO lesson_page_blocks
                (lesson_page_id, type, content, display_order, row_index, parent_block_id)
            VALUES (q.lesson_page_id, 'BUTTON',
                    jsonb_build_object('label', option_text, 'color', 'primary', 'size', 'MEDIUM'),
                    i, i, q.id)
            RETURNING id INTO child;
            IF i = (q.content ->> 'correctIndex')::INT THEN
                correct := child;
            END IF;
        END LOOP;
        UPDATE lesson_page_blocks
        SET type = 'ACTIVITY',
            content = jsonb_build_object('prompt', q.content ->> 'prompt',
                                         'explanation', COALESCE(q.content ->> 'explanation', ''),
                                         'correctButtonId', correct)
        WHERE id = q.id;
    END LOOP;
END $$;

ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_type_check
    CHECK (type IN ('TEXT', 'IMAGE', 'BUTTON', 'TEXT_INPUT', 'GROUP', 'ACTIVITY'));

-- Neither groups nor activities nest.
ALTER TABLE lesson_page_blocks
    ADD CONSTRAINT lesson_page_blocks_group_no_nesting_check
    CHECK (type NOT IN ('GROUP', 'ACTIVITY') OR parent_block_id IS NULL);

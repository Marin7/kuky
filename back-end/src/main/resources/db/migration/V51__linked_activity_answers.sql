-- Spec 074: an ACTIVITY no longer owns its answer buttons. It links up to 4 existing BUTTON blocks
-- of the same page through content.answerIds (ordered); content.correctButtonId stays one of them.
-- Each old BUTTON child becomes an ordinary top-level block (id kept, so the links and the correct
-- answer carry over exactly), its own row right after the activity's row, in the original order.
-- No block-count limit is applied here: a page pushed over 100 blocks keeps everything and simply
-- cannot gain more blocks until it is back under the limit.
DO $$
DECLARE
    a RECORD;
    c RECORD;
    n INT;
    r INT;
    end_disp INT;
    i INT;
    ids JSONB;
BEGIN
    FOR a IN SELECT id, lesson_page_id FROM lesson_page_blocks
             WHERE type = 'ACTIVITY' ORDER BY lesson_page_id, display_order LOOP
        SELECT count(*) INTO n FROM lesson_page_blocks WHERE parent_block_id = a.id;
        ids := '[]'::jsonb;
        IF n > 0 THEN
            -- Positions move as earlier activities are converted, so read them fresh.
            SELECT row_index INTO r FROM lesson_page_blocks WHERE id = a.id;
            SELECT max(display_order) INTO end_disp FROM lesson_page_blocks
            WHERE lesson_page_id = a.lesson_page_id AND parent_block_id IS NULL AND row_index = r;
            UPDATE lesson_page_blocks SET display_order = display_order + n
            WHERE lesson_page_id = a.lesson_page_id AND parent_block_id IS NULL
              AND display_order > end_disp;
            UPDATE lesson_page_blocks SET row_index = row_index + n
            WHERE lesson_page_id = a.lesson_page_id AND parent_block_id IS NULL AND row_index > r;
            i := 0;
            FOR c IN SELECT id FROM lesson_page_blocks
                     WHERE parent_block_id = a.id ORDER BY display_order LOOP
                i := i + 1;
                UPDATE lesson_page_blocks
                SET parent_block_id = NULL, display_order = end_disp + i, row_index = r + i
                WHERE id = c.id;
                ids := ids || to_jsonb(c.id::text);
            END LOOP;
        END IF;
        UPDATE lesson_page_blocks
        SET content = (content - 'answerIds') || jsonb_build_object('answerIds', ids)
        WHERE id = a.id;
    END LOOP;
END $$;

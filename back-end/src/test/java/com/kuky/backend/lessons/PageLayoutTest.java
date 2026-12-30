package com.kuky.backend.lessons;

import com.kuky.backend.lessons.exception.GroupFullException;
import com.kuky.backend.lessons.service.PageLayout;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PageLayoutTest {

    private final UUID a = UUID.randomUUID();
    private final UUID b = UUID.randomUUID();
    private final UUID c = UUID.randomUUID();
    private final UUID d = UUID.randomUUID();
    private final UUID f = UUID.randomUUID();

    @Test
    void maxPerRow_isSix() {
        assertEquals(6, PageLayout.MAX_PER_ROW);
    }

    @Test
    void singleBlockRows_accepted() {
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(c), List.of(a), List.of(b)), Set.of(a, b, c)));
    }

    @Test
    void rowsOfTwoAndThree_accepted() {
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b), List.of(c)), Set.of(a, b, c)));
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b, c)), Set.of(a, b, c)));
    }

    @Test
    void emptyPage_acceptsNoRows() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(), Set.of()));
    }

    @Test
    void emptyRowsListForNonEmptyPage_rejected() {
        assertThrows(IllegalArgumentException.class,
                () -> PageLayout.validate(List.of(), Set.of(a)));
    }

    @Test
    void emptyRow_rejected() {
        assertThrows(IllegalArgumentException.class,
                () -> PageLayout.validate(List.of(List.of(a), List.of()), Set.of(a)));
    }

    @Test
    void rowsOfFourToSix_accepted() {
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b, c, d), List.of(e, f)), Set.of(a, b, c, d, e, f)));
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b, c, d, e), List.of(f)), Set.of(a, b, c, d, e, f)));
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b, c, d, e, f)), Set.of(a, b, c, d, e, f)));
    }

    @Test
    void rowOfSeven_rejected() {
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a, b, c, d, e, f, g)), Set.of(a, b, c, d, e, f, g)));
    }

    @Test
    void repeatedId_rejected() {
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a, a)), Set.of(a)));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a), List.of(a), List.of(b)), Set.of(a, b)));
    }

    @Test
    void missingOrUnknownId_rejected() {
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a)), Set.of(a, b)));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a), List.of(UUID.randomUUID())), Set.of(a, b)));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a, b)), Set.of(a)));
    }
    // --- groups (spec 068) ---

    private final UUID g = UUID.randomUUID();
    private final UUID g2 = UUID.randomUUID();
    private final UUID e = UUID.randomUUID();

    private Map<UUID, String> types(List<UUID> ids, UUID... groups) {
        Map<UUID, String> t = new HashMap<>();
        for (UUID id : ids) {
            t.put(id, "TEXT");
        }
        for (UUID grp : groups) {
            t.put(grp, "GROUP");
        }
        return t;
    }

    @Test
    void groupLimits() {
        assertEquals(6, PageLayout.MAX_GROUP_PER_ROW);
        assertEquals(10, PageLayout.MAX_GROUP_CHILDREN);
    }

    @Test
    void groupWithRowsOfOneAndTwo_accepted() {
        Map<UUID, String> t = types(List.of(a, b, c, d, e), g);
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(g)),
                Map.of(g, List.of(List.of(a, b), List.of(c), List.of(d, e))), t));
    }

    @Test
    void emptyGroupAndNullGroups_accepted() {
        Map<UUID, String> t = types(List.of(a), g);
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(g), List.of(a)), Map.of(g, List.of()), t));
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(g), List.of(a)), null, t));
    }

    @Test
    void groupRowOfSix_accepted() {
        Map<UUID, String> t = types(List.of(a, b, c, d, e, f), g);
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(g)), Map.of(g, List.of(List.of(a, b, c, d, e, f))), t));
    }

    @Test
    void groupRowOfSeven_rejected() {
        UUID h = UUID.randomUUID();
        Map<UUID, String> t = types(List.of(a, b, c, d, e, f, h), g);
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g)), Map.of(g, List.of(List.of(a, b, c, d, e, f, h))), t));
    }

    @Test
    void emptyGroupRow_rejected() {
        Map<UUID, String> t = types(List.of(a), g);
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g)), Map.of(g, List.of(List.of(a), List.of())), t));
    }

    @Test
    void elevenChildren_isGroupFull_tenAccepted() {
        List<UUID> ids = new java.util.ArrayList<>();
        for (int i = 0; i < 11; i++) {
            ids.add(UUID.randomUUID());
        }
        List<List<UUID>> eleven = ids.stream().map(List::of).toList();
        Map<UUID, String> t11 = types(ids, g);
        assertThrows(GroupFullException.class, () -> PageLayout.validate(
                List.of(List.of(g)), Map.of(g, eleven), t11));
        List<UUID> tenIds = ids.subList(0, 10);
        Map<UUID, String> t10 = types(tenIds, g);
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(g)), Map.of(g, tenIds.stream().map(List::of).toList()), t10));
    }

    @Test
    void groupInsideGroup_rejected() {
        Map<UUID, String> t = types(List.of(a), g, g2);
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g), List.of(a)), Map.of(g, List.of(List.of(g2))), t));
    }

    @Test
    void groupKeyNotAGroupOrNotTopLevel_rejected() {
        Map<UUID, String> t = types(List.of(a, b), g);
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g), List.of(a)), Map.of(a, List.of(List.of(b))), t));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a), List.of(b)), Map.of(g, List.of()), t));
    }

    @Test
    void childAlsoInRowsOrTwoGroups_rejected() {
        Map<UUID, String> t = types(List.of(a), g, g2);
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g), List.of(g2), List.of(a)), Map.of(g, List.of(List.of(a))), t));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g), List.of(g2)),
                Map.of(g, List.of(List.of(a)), g2, List.of(List.of(a))), t));
    }

    @Test
    void missingBlock_rejectedWithGroups() {
        Map<UUID, String> t = types(List.of(a, b), g);
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(g)), Map.of(g, List.of(List.of(a))), t));
    }

    // ---- Activities (spec 069): a container of BUTTON answers, one per row, at most 4 ----------

    private Map<UUID, String> types(Object... pairs) {
        Map<UUID, String> m = new HashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            m.put((UUID) pairs[i], (String) pairs[i + 1]);
        }
        return m;
    }

    @Test
    void activityIsAPlainTopLevelBlock_holdsNothing_andNeverNests() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b, c)), Map.of(),
                types(a, "ACTIVITY", b, "BUTTON", c, "BUTTON")));
        // buttons linked to an activity may sit in a group
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a), List.of(d)),
                Map.of(d, List.of(List.of(b), List.of(c))), types(a, "ACTIVITY", b, "BUTTON", c, "BUTTON", d, "GROUP")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "ACTIVITY", b, "BUTTON")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a), List.of(d)),
                Map.of(d, List.of(List.of(a))), types(a, "ACTIVITY", d, "GROUP")));
    }

    @Test
    void fillAnswerIsTopLevelOnly_neverInAGroupOrActivity() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "FILL_ANSWER", b, "TEXT")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "FILL_ANSWER")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "ACTIVITY", b, "FILL_ANSWER")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a), List.of(b)),
                Map.of(a, List.of(List.of(b))), types(a, "FILL_ANSWER", b, "TEXT")));
    }

    @Test
    void multiBlankIsTopLevelOnly_neverInAGroup() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "MULTI_BLANK", b, "TEXT")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "MULTI_BLANK")));
    }

    @Test
    void matchingIsTopLevelOnly_butItsLinkedBlocksMayBeGrouped() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "MATCHING", b, "TEXT")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "MATCHING")));
    }

    @Test
    void sortIsTopLevelOnly_butItsLinkedBlocksMayBeGrouped() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "SORT", b, "BUTTON")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "SORT")));
    }

    @Test
    void findErrorsIsTopLevelOnly_butItsLinkedBlocksMayBeGrouped() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "FIND_ERRORS", b, "BUTTON")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "FIND_ERRORS")));
    }

    @Test
    void conversationsAreTopLevelOnly() {
        for (String type : List.of("CHAT", "SCENE")) {
            assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                    types(a, type, b, "BUTTON")));
            assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                    Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, type)));
        }
    }

    @Test
    void classifyIsTopLevelOnly_butItsLinkedBlocksMayBeGrouped() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "CLASSIFY", b, "GROUP")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "CLASSIFY")));
    }

    @Test
    void linkedDragDropIsTopLevelOnly_butItsLinkedBlocksMayBeGrouped() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a, b)), Map.of(),
                types(a, "DRAG_DROP_LINKED", b, "TEXT")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "DRAG_DROP_LINKED")));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(List.of(List.of(a), List.of(b)),
                Map.of(a, List.of(List.of(b))), types(a, "DRAG_DROP_LINKED", b, "BUTTON")));
        assertDoesNotThrow(() -> PageLayout.validate(List.of(List.of(a), List.of(c)),
                Map.of(a, List.of(List.of(b))), types(a, "GROUP", b, "TEXT_INPUT", c, "DRAG_DROP_LINKED")));
    }
}

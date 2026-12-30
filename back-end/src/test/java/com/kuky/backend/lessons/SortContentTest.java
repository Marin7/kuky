package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.SortContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Random;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class SortContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID PAGE = UUID.randomUUID();
    private static final UUID A = UUID.randomUUID();
    private static final UUID B = UUID.randomUUID();
    private static final UUID C = UUID.randomUUID();
    private static final UUID D = UUID.randomUUID();
    private static final UUID GROUP = UUID.randomUUID();
    private static final UUID PIC = UUID.randomUUID();

    private static JsonNode json(String s) {
        try {
            return M.readTree(s);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static PageBlock button(UUID id, String label, int order, UUID parent) {
        ObjectNode c = M.createObjectNode();
        c.put("label", label);
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "BUTTON", c, order, now, now, null, null, order, parent);
    }

    private static PageBlock text(UUID id, String json, int order) {
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "TEXT", json(json), order, now, now, null, null, order, null);
    }

    private static PageBlock image(UUID id, UUID imageId, String alt, int order) {
        ObjectNode c = M.createObjectNode();
        c.put("alt", alt);
        c.put("caption", "");
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "IMAGE", c, order, now, now, imageId, 1, order, null);
    }

    private static PageBlock other(UUID id, String type, int order, UUID parent) {
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, type, M.createObjectNode(), order, now, now, null, null, order, parent);
    }

    private static JsonNode content(UUID... ids) {
        ObjectNode n = M.createObjectNode();
        n.put("prompt", "Ordena");
        n.put("explanation", "Bien.");
        var arr = n.putArray("itemIds");
        for (UUID id : ids) {
            arr.add(id.toString());
        }
        return n;
    }

    /** Yo me llamo Ana: four buttons in one row, placed in the correct order. */
    private static final List<PageBlock> SENTENCE = List.of(button(A, "Yo", 0, null), button(B, "me", 1, null),
            button(C, "llamo", 2, null), button(D, "Ana", 3, null));

    @Test
    void normalizeKeepsOnlyWhitelistedShape() {
        JsonNode in = json("{\"extra\":1,\"prompt\":\"  Ordena\\n\",\"explanation\":\"Bien.\",\"itemIds\":[\""
                + A + "\",\"" + B + "\"]}");
        assertEquals(json("{\"prompt\":\"Ordena\",\"explanation\":\"Bien.\",\"itemIds\":[\"" + A + "\",\"" + B + "\"]}"),
                SortContent.normalize(in));
    }

    @Test
    void emptyDraftIsValid() {
        assertEquals(json("{\"prompt\":\"\",\"explanation\":\"\",\"itemIds\":[]}"),
                SortContent.normalize(json("{}")));
    }

    @Test
    void normalizeRejectsBadInput() {
        assertThrows(IllegalArgumentException.class, () -> SortContent.normalize(json("[]")));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.normalize(json("{\"itemIds\":[\"nope\"]}")));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.normalize(json("{\"itemIds\":[\"" + A + "\",\"" + A + "\"]}")));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.normalize(json("{\"itemIds\":\"" + A + "\"}")));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.normalize(json("{\"explanation\":5}")));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.normalize(json("{\"prompt\":\"" + "x".repeat(301) + "\"}")));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.normalize(json("{\"explanation\":\"" + "x".repeat(301) + "\"}")));
    }

    @Test
    void arrowsAreKeptOnlyWhenTrue() {
        String items = "\"itemIds\":[\"" + A + "\",\"" + B + "\"]";
        JsonNode on = SortContent.normalize(json("{" + items + ",\"arrows\":true}"));
        assertEquals(json("true"), on.get("arrows"));
        assertEquals(json("true"), SortContent.without(on, Set.of(B)).get("arrows"));
        assertEquals(json("true"), SortContent.publicView(on, List.of(B, A)).get("arrows"));
        JsonNode off = SortContent.normalize(json("{" + items + ",\"arrows\":false}"));
        assertFalse(off.has("arrows"));
        assertFalse(SortContent.publicView(off, List.of(B, A)).has("arrows"));
    }

    @Test
    void elevenItemsIsFull() {
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            ids.add("\"" + UUID.randomUUID() + "\"");
        }
        assertThrows(ActivityFullException.class,
                () -> SortContent.normalize(json("{\"itemIds\":[" + String.join(",", ids) + "]}")));
    }

    @Test
    void withoutDropsRemovedItems() {
        JsonNode out = SortContent.without(content(A, B, C), Set.of(B));
        assertEquals(List.of(A, C), SortContent.itemIds(out));
        assertEquals("Ordena", out.path("prompt").asText());
    }

    @Test
    void existingItemsSkipsDeletedAndWrongTypes() {
        List<PageBlock> page = List.of(button(A, "x", 0, null), other(B, "TEXT_INPUT", 1, null));
        assertEquals(List.of(A), SortContent.existingItems(content(A, B, C), page));
    }

    @Test
    void slotOrderFollowsPageReadingOrderNotListOrder() {
        // Page: [D] [group: C, A] [B] -> reading order D, C, A, B.
        List<PageBlock> page = List.of(button(D, "d", 0, null), other(GROUP, "GROUP", 1, null),
                button(B, "b", 2, null), button(A, "a", 1, GROUP), button(C, "c", 0, GROUP));
        assertEquals(List.of(D, C, A, B), SortContent.slotOrder(content(A, B, C, D), page));
    }

    @Test
    void itemKeysCompareVisibleContent() {
        PageBlock t1 = text(A, "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":["
                + "{\"type\":\"text\",\"text\":\"la\",\"marks\":[{\"type\":\"bold\"}]}]}]}", 0);
        PageBlock t2 = text(B, "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":["
                + "{\"type\":\"text\",\"text\":\" la \"}]}]}", 1);
        assertEquals(SortContent.itemKey(t1), SortContent.itemKey(t2));
        assertNotEquals(SortContent.itemKey(button(C, "la", 2, null)), SortContent.itemKey(t1));
        assertEquals(SortContent.itemKey(image(A, PIC, "gato", 0)), SortContent.itemKey(image(B, PIC, "gato", 1)));
        assertNotEquals(SortContent.itemKey(image(A, PIC, "gato", 0)), SortContent.itemKey(image(B, PIC, "perro", 1)));
    }

    @Test
    void playableNeedsTwoItemsThatAreNotAllTheSame() {
        assertTrue(SortContent.isPlayable(content(A, B), SENTENCE));
        assertFalse(SortContent.isPlayable(content(A), SENTENCE));
        assertFalse(SortContent.isPlayable(content(A, UUID.randomUUID()), SENTENCE));
        List<PageBlock> same = List.of(button(A, "la", 0, null), button(B, "la", 1, null));
        assertFalse(SortContent.isPlayable(content(A, B), same));
    }

    @Test
    void shuffleIsAlwaysAPermutationAndNeverCorrect() {
        Random random = new Random(42);
        // "la casa la": two interchangeable items, so a draw that only swaps them is still correct.
        UUID e = UUID.randomUUID();
        List<PageBlock> dup = List.of(button(A, "la", 0, null), button(B, "casa", 1, null), button(e, "la", 2, null));
        for (List<PageBlock> page : List.of(SENTENCE, dup)) {
            JsonNode c = page == SENTENCE ? content(A, B, C, D) : content(A, B, e);
            List<UUID> correct = SortContent.existingItems(c, page);
            for (int i = 0; i < 1000; i++) {
                List<UUID> shown = SortContent.shuffle(c, page, random);
                assertEquals(new HashSet<>(correct), new HashSet<>(shown));
                assertEquals(correct.size(), shown.size());
                boolean[] right = SortContent.check(c, page, shown.stream().map(UUID::toString).toList());
                boolean all = true;
                for (boolean r : right) {
                    all &= r;
                }
                assertFalse(all, "shuffle must never be the correct arrangement");
            }
        }
    }

    @Test
    void checkMarksEachPosition() {
        JsonNode c = content(A, B, C, D);
        assertArrayEquals(new boolean[] {true, true, true, true},
                SortContent.check(c, SENTENCE, ids(A, B, C, D)));
        assertArrayEquals(new boolean[] {false, true, true, false},
                SortContent.check(c, SENTENCE, ids(D, B, C, A)));
    }

    @Test
    void interchangeableItemsMayTradePlaces() {
        UUID e = UUID.randomUUID();
        List<PageBlock> page = List.of(button(A, "la", 0, null), button(B, "casa", 1, null), button(e, "la", 2, null));
        assertArrayEquals(new boolean[] {true, true, true},
                SortContent.check(content(A, B, e), page, ids(e, B, A)));
    }

    @Test
    void checkRejectsAnythingButAPermutation() {
        JsonNode c = content(A, B, C, D);
        assertThrows(IllegalArgumentException.class, () -> SortContent.check(c, SENTENCE, null));
        assertThrows(IllegalArgumentException.class, () -> SortContent.check(c, SENTENCE, ids(A, B, C)));
        assertThrows(IllegalArgumentException.class, () -> SortContent.check(c, SENTENCE, ids(A, A, C, D)));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.check(c, SENTENCE, ids(A, B, C, UUID.randomUUID())));
        assertThrows(IllegalArgumentException.class,
                () -> SortContent.check(c, SENTENCE, Arrays.asList(A.toString(), B.toString(), C.toString(), "x")));
    }

    @Test
    void revealGivesTheExistingItemsInCorrectOrder() {
        assertEquals(ids(A, C), SortContent.revealOrder(content(A, UUID.randomUUID(), C),
                List.of(button(A, "a", 0, null), button(C, "c", 1, null))));
    }

    @Test
    void publicViewHasNoOrderOrExplanation() {
        JsonNode pub = SortContent.publicView(content(A, B), List.of(B, A));
        assertEquals(json("{\"prompt\":\"Ordena\",\"slotIds\":[\"" + B + "\",\"" + A + "\"]}"), pub);
        assertFalse(pub.has("itemIds"));
        assertFalse(pub.has("explanation"));
    }

    private static List<String> ids(UUID... ids) {
        return Arrays.stream(ids).map(UUID::toString).toList();
    }

    private static PageBlock withClip(PageBlock b, UUID clip) {
        return new PageBlock(b.id(), b.lessonPageId(), b.type(), b.content(), b.displayOrder(), b.createdAt(),
                b.updatedAt(), b.imageId(), b.imageVersion(), b.rowIndex(), b.parentBlockId(),
                null, null, null, null, clip, 1);
    }

    /** Spec 097: what an item sounds like is part of what it is. */
    @Test
    void itemsThatLookTheSameButSoundDifferentAreDifferent() {
        UUID clip = UUID.randomUUID();
        String doc = "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":["
                + "{\"type\":\"text\",\"text\":\"Escucha\"}]}]}";
        List<PageBlock> looks = List.of(text(A, doc, 0), button(A, "Escucha", 0, null), image(A, PIC, "gato", 0));
        for (PageBlock b : looks) {
            assertEquals(SortContent.itemKey(withClip(b, clip)), SortContent.itemKey(withClip(b, clip)));
            assertNotEquals(SortContent.itemKey(withClip(b, clip)), SortContent.itemKey(withClip(b, UUID.randomUUID())));
            assertNotEquals(SortContent.itemKey(withClip(b, clip)), SortContent.itemKey(b));
        }
        List<PageBlock> sameClip = List.of(withClip(text(A, doc, 0), clip), withClip(text(B, doc, 1), clip));
        assertFalse(SortContent.isPlayable(content(A, B), sameClip));
        List<PageBlock> twoClips = List.of(withClip(text(A, doc, 0), clip), withClip(text(B, doc, 1), UUID.randomUUID()));
        assertTrue(SortContent.isPlayable(content(A, B), twoClips));
        assertArrayEquals(new boolean[]{false, false},
                SortContent.check(content(A, B), twoClips, List.of(B.toString(), A.toString())));
    }
}

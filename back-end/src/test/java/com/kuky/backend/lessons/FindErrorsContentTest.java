package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.FindErrorsContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FindErrorsContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID PAGE = UUID.randomUUID();
    private static final UUID A = UUID.randomUUID();
    private static final UUID B = UUID.randomUUID();
    private static final UUID C = UUID.randomUUID();
    private static final UUID D = UUID.randomUUID();
    private static final UUID GROUP = UUID.randomUUID();

    private static PageBlock button(UUID id, String label, int order, UUID parent) {
        ObjectNode c = M.createObjectNode();
        c.put("label", label);
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "BUTTON", c, order, now, now, null, null, order, parent);
    }

    private static PageBlock other(UUID id, String type, int order, UUID parent) {
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, type, M.createObjectNode(), order, now, now, null, null, order, parent);
    }

    /** Items as {id, wrong, correction} triples. */
    private static ObjectNode content(Object... triples) {
        ObjectNode n = M.createObjectNode();
        n.put("prompt", "Encuentra los errores");
        n.put("explanation", "Bien.");
        ArrayNode arr = n.putArray("items");
        for (int i = 0; i < triples.length; i += 3) {
            ObjectNode o = arr.addObject();
            o.put("id", triples[i].toString());
            o.put("wrong", (Boolean) triples[i + 1]);
            o.put("correction", (String) triples[i + 2]);
        }
        return n;
    }

    /** Yo(A) tiene(B) veinte(C) año(D), one row. */
    private static List<PageBlock> sentence() {
        return List.of(button(A, "Yo", 0, null), button(B, "tiene", 1, null),
                button(C, "veinte", 2, null), button(D, "año", 3, null));
    }

    private static JsonNode twoErrors() {
        return FindErrorsContent.normalize(content(A, false, "", B, true, "tengo", C, false, "", D, true, ""));
    }

    @Test
    void normalizeKeepsTheWhitelistShapeAndDefaultsWrongToFalse() {
        ObjectNode raw = content(A, true, "  tengo   yo ");
        raw.put("extra", 1);
        ((ObjectNode) raw.get("items").get(0)).put("junk", "x");
        ObjectNode noWrong = ((ArrayNode) raw.get("items")).addObject();
        noWrong.put("id", B.toString());
        JsonNode n = FindErrorsContent.normalize(raw);
        assertEquals(Set.of("prompt", "explanation", "items"), fieldNames(n));
        assertEquals(Set.of("id", "wrong", "correction"), fieldNames(n.get("items").get(0)));
        assertEquals("tengo yo", n.get("items").get(0).get("correction").asText());
        assertFalse(n.get("items").get(1).get("wrong").asBoolean());
        assertEquals("", n.get("items").get(1).get("correction").asText());
    }

    @Test
    void emptyDraftIsValid() {
        JsonNode n = FindErrorsContent.normalize(M.createObjectNode());
        assertEquals(0, n.get("items").size());
        assertEquals("", n.get("prompt").asText());
    }

    @Test
    void normalizeRejectsBadInput() {
        assertThrows(IllegalArgumentException.class, () -> FindErrorsContent.normalize(json(
                "{\"items\":[{\"id\":\"nope\"}]}")));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.normalize(content(A, false, "", A, true, "")));
        assertThrows(IllegalArgumentException.class, () -> FindErrorsContent.normalize(json(
                "{\"items\":[{\"id\":\"" + A + "\",\"wrong\":\"yes\"}]}")));
        assertThrows(IllegalArgumentException.class, () -> FindErrorsContent.normalize(json(
                "{\"explanation\":5}")));
        ObjectNode longPrompt = content();
        longPrompt.put("prompt", "x".repeat(301));
        assertThrows(IllegalArgumentException.class, () -> FindErrorsContent.normalize(longPrompt));
        ObjectNode longExplanation = content();
        longExplanation.put("explanation", "x".repeat(301));
        assertThrows(IllegalArgumentException.class, () -> FindErrorsContent.normalize(longExplanation));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.normalize(content(A, true, "x".repeat(101))));
        // A correction only belongs to an error.
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.normalize(content(A, false, "tengo")));
    }

    @Test
    void moreThanTwentyItemsIsFull() {
        List<Object> triples = new ArrayList<>();
        for (int i = 0; i < 21; i++) {
            triples.addAll(List.of(UUID.randomUUID(), false, ""));
        }
        assertThrows(ActivityFullException.class, () -> FindErrorsContent.normalize(content(triples.toArray())));
        assertEquals(20, FindErrorsContent.normalize(content(triples.subList(0, 60).toArray())).get("items").size());
    }

    @Test
    void withoutDropsItemsWithTheirMarks() {
        JsonNode n = FindErrorsContent.without(twoErrors(), Set.of(B));
        assertEquals(List.of(A, C, D), FindErrorsContent.itemIds(n));
        assertEquals(List.of(D), FindErrorsContent.errorIds(n, sentence()));
    }

    @Test
    void existingItemsFollowReadingOrderNotTeacherOrder() {
        // Teacher lists the errors first; the page shows: B, a group holding D then A, then C; a text input is skipped.
        JsonNode stored = FindErrorsContent.normalize(content(D, true, "", A, false, "", C, false, "", B, true, ""));
        List<PageBlock> page = List.of(
                button(B, "b", 0, null),
                other(GROUP, "GROUP", 1, null),
                button(D, "d", 0, GROUP),
                button(A, "a", 1, GROUP),
                other(C, "TEXT_INPUT", 2, null));
        assertEquals(List.of(B, D, A), FindErrorsContent.existingItems(stored, page));
        assertEquals(List.of(B, D), FindErrorsContent.errorIds(stored, page));
    }

    @Test
    void playableNeedsTwoItemsAnErrorAndACorrectOne() {
        assertTrue(FindErrorsContent.isPlayable(twoErrors(), sentence()));
        assertFalse(FindErrorsContent.isPlayable(
                FindErrorsContent.normalize(content(A, true, "")), sentence()));
        assertFalse(FindErrorsContent.isPlayable(
                FindErrorsContent.normalize(content(A, false, "", B, false, "")), sentence()));
        assertFalse(FindErrorsContent.isPlayable(
                FindErrorsContent.normalize(content(A, true, "", B, true, "")), sentence()));
        // Both errors deleted from the page.
        assertFalse(FindErrorsContent.isPlayable(twoErrors(),
                List.of(button(A, "Yo", 0, null), button(C, "veinte", 1, null))));
    }

    @Test
    void checkReportsOnlyTheSelectedBlocks() {
        assertArrayEquals(new boolean[] {true, true},
                FindErrorsContent.check(twoErrors(), sentence(), List.of(D.toString(), B.toString())));
        assertArrayEquals(new boolean[] {true, false},
                FindErrorsContent.check(twoErrors(), sentence(), List.of(B.toString(), A.toString())));
    }

    @Test
    void checkJudgesByIdentityNotLabel() {
        UUID es1 = UUID.randomUUID();
        UUID es2 = UUID.randomUUID();
        List<PageBlock> page = List.of(button(es1, "es", 0, null), button(es2, "es", 1, null),
                button(A, "Ella", 2, null));
        JsonNode stored = FindErrorsContent.normalize(content(es1, false, "", es2, true, "está", A, false, ""));
        assertArrayEquals(new boolean[] {false}, FindErrorsContent.check(stored, page, List.of(es1.toString())));
        assertArrayEquals(new boolean[] {true}, FindErrorsContent.check(stored, page, List.of(es2.toString())));
    }

    @Test
    void checkRejectsABadSelection() {
        JsonNode stored = twoErrors();
        List<PageBlock> page = sentence();
        assertThrows(IllegalArgumentException.class, () -> FindErrorsContent.check(stored, page, null));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.check(stored, page, List.of(B.toString())));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.check(stored, page, List.of(B.toString(), B.toString())));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.check(stored, page, List.of(B.toString(), UUID.randomUUID().toString())));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.check(stored, page, Arrays.asList(B.toString(), "nope")));
        assertThrows(IllegalArgumentException.class,
                () -> FindErrorsContent.check(stored, page, Arrays.asList(B.toString(), null)));
    }

    @Test
    void correctionsOmitEmptyOnesInReadingOrder() {
        Map<String, String> c = FindErrorsContent.corrections(twoErrors(), sentence());
        assertEquals(Map.of(B.toString(), "tengo"), c);
    }

    @Test
    void publicViewCarriesNoAnswer() {
        JsonNode v = FindErrorsContent.publicView(twoErrors(), sentence());
        assertEquals(Set.of("prompt", "errorCount", "itemIds"), fieldNames(v));
        assertEquals(2, v.get("errorCount").asInt());
        assertEquals(List.of(A.toString(), B.toString(), C.toString(), D.toString()),
                M.convertValue(v.get("itemIds"), List.class));
    }

    private static Set<String> fieldNames(JsonNode n) {
        Set<String> out = new java.util.HashSet<>();
        n.fieldNames().forEachRemaining(out::add);
        return out;
    }

    private static JsonNode json(String s) {
        try {
            return M.readTree(s);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}

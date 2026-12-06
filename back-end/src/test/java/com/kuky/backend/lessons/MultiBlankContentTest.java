package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.MultiBlankContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MultiBlankContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID PAGE = UUID.randomUUID();
    private static final UUID A = UUID.randomUUID();
    private static final UUID B = UUID.randomUUID();

    private static JsonNode json(String s) {
        try {
            return M.readTree(s);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static PageBlock block(UUID id, String type) {
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, type, M.createObjectNode(), 0, now, now, null, null, 0, null);
    }

    private static final List<PageBlock> PAGE_BOTH = List.of(block(A, "TEXT_INPUT"), block(B, "TEXT_INPUT"));

    private static String two() {
        return "{\"prompt\":\"Completa\",\"blanks\":[{\"inputId\":\"" + A + "\",\"acceptedAnswers\":[\"soy\"]},"
                + "{\"inputId\":\"" + B + "\",\"acceptedAnswers\":[\"eres\",\"ere\"]}],\"explanation\":\"Verbo ser.\"}";
    }

    @Test
    void normalizeKeepsOnlyWhitelistedShape() {
        JsonNode out = MultiBlankContent.normalize(json(two().replace("\"explanation\"", "\"extra\":1,\"explanation\"")),
                false);
        assertEquals(3, out.size());
        assertFalse(out.has("extra"));
        assertEquals(2, out.get("blanks").size());
        assertEquals(A.toString(), out.get("blanks").get(0).get("inputId").asText());
    }

    @Test
    void deduplicatesAnswersIgnoringCaseAndSpaces() {
        JsonNode out = MultiBlankContent.normalize(json("{\"blanks\":[{\"inputId\":\"" + A
                + "\",\"acceptedAnswers\":[\"Soy \",\" soy\",\"SOY\",\"es  ta\"]}]}"), false);
        assertEquals(2, out.get("blanks").get(0).get("acceptedAnswers").size());
        assertEquals("es ta", out.get("blanks").get(0).get("acceptedAnswers").get(1).asText());
    }

    @Test
    void rejectsInvalidContent() {
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json("{\"blanks\":[]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"blanks\":[{\"inputId\":\"" + A + "\",\"acceptedAnswers\":[]}]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"blanks\":[{\"inputId\":\"not-a-uuid\",\"acceptedAnswers\":[\"x\"]}]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"blanks\":[{\"acceptedAnswers\":[\"x\"]}]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"blanks\":[{\"inputId\":\"" + A + "\",\"acceptedAnswers\":[\"x\"]},"
                        + "{\"inputId\":\"" + A + "\",\"acceptedAnswers\":[\"y\"]}]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"blanks\":[{\"inputId\":\"" + A + "\",\"acceptedAnswers\":[\"" + "x".repeat(101) + "\"]}]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"blanks\":[{\"inputId\":\"" + A + "\",\"acceptedAnswers\":[\"" + String.join("\",\"",
                        java.util.stream.IntStream.range(0, 11).mapToObj(i -> "r" + i).toList()) + "\"]}]}"), false));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"prompt\":\"" + "p".repeat(301) + "\",\"blanks\":[]}"), true));
        assertThrows(IllegalArgumentException.class, () -> MultiBlankContent.normalize(json(
                "{\"explanation\":\"" + "e".repeat(301) + "\",\"blanks\":[]}"), true));
    }

    @Test
    void moreThanTenBlanksIsActivityFull() {
        String blanks = String.join(",", java.util.Collections.nCopies(11,
                "{\"inputId\":\"" + UUID.randomUUID() + "\",\"acceptedAnswers\":[\"x\"]}"));
        assertThrows(ActivityFullException.class, () -> MultiBlankContent.normalize(
                json("{\"blanks\":[" + blanks + "]}"), false));
    }

    @Test
    void draftMayHaveNoBlanksButAnUpdateMay_not() {
        JsonNode draft = MultiBlankContent.normalize(json("{\"prompt\":\"\",\"blanks\":[],\"explanation\":\"\"}"), true);
        assertFalse(MultiBlankContent.isPlayable(draft, PAGE_BOTH));
        assertThrows(IllegalArgumentException.class,
                () -> MultiBlankContent.normalize(json("{\"blanks\":[]}"), false));
    }

    @Test
    void playableNeedsAnExistingTextInput() {
        JsonNode c = MultiBlankContent.normalize(json(two()), false);
        assertTrue(MultiBlankContent.isPlayable(c, PAGE_BOTH));
        assertTrue(MultiBlankContent.isPlayable(c, List.of(block(A, "TEXT_INPUT"))));
        assertFalse(MultiBlankContent.isPlayable(c, List.of(block(A, "BUTTON"), block(B, "TEXT"))));
        assertEquals(List.of(B), MultiBlankContent.existingInputIds(c, List.of(block(B, "TEXT_INPUT"))));
    }

    @Test
    void withoutDropsOnlyTheRemovedBoxes() {
        JsonNode c = MultiBlankContent.normalize(json(two()), false);
        assertSame(c, MultiBlankContent.without(c, Set.of(UUID.randomUUID())));
        JsonNode out = MultiBlankContent.without(c, Set.of(A));
        assertEquals(List.of(B), MultiBlankContent.inputIds(out));
        assertEquals(List.of(A, B), MultiBlankContent.inputIds(c));
    }

    @Test
    void checkMatchesPerBoxInOrder() {
        JsonNode c = MultiBlankContent.normalize(json(two()), false);
        assertEquals(List.of(true, true), MultiBlankContent.check(c, PAGE_BOTH, List.of("  SOY ", "ere")));
        assertEquals(List.of(true, false), MultiBlankContent.check(c, PAGE_BOTH, List.of("soy", "éres")));
        assertEquals(List.of(false, false), MultiBlankContent.check(c, PAGE_BOTH, Arrays.asList("", null)));
        assertEquals(List.of(false, true), MultiBlankContent.check(c, PAGE_BOTH, List.of("x".repeat(501), "eres")));
        // only the existing box is checked once the other is gone
        assertEquals(List.of(true), MultiBlankContent.check(c, List.of(block(B, "TEXT_INPUT")), List.of("eres")));
    }

    @Test
    void publicViewHasNoAnswers() {
        JsonNode c = MultiBlankContent.normalize(json(two()), false);
        JsonNode pub = MultiBlankContent.publicView(c, PAGE_BOTH);
        assertEquals("Completa", pub.get("prompt").asText());
        assertEquals(2, pub.get("blankIds").size());
        assertFalse(pub.has("blanks"));
        assertFalse(pub.has("explanation"));
        assertFalse(pub.toString().contains("soy"));
    }
}

package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.MatchingContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class MatchingContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID PAGE = UUID.randomUUID();
    private static final UUID L1 = UUID.randomUUID();
    private static final UUID L2 = UUID.randomUUID();
    private static final UUID R1 = UUID.randomUUID();
    private static final UUID R2 = UUID.randomUUID();
    private static final UUID R3 = UUID.randomUUID();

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

    private static final List<PageBlock> PAGE_ALL = List.of(block(L1, "BUTTON"), block(L2, "TEXT"),
            block(R1, "IMAGE"), block(R2, "BUTTON"), block(R3, "TEXT"));

    private static String full() {
        return "{\"prompt\":\"Une\",\"explanation\":\"Bien.\",\"leftIds\":[\"" + L1 + "\",\"" + L2 + "\"],"
                + "\"rightIds\":[\"" + R1 + "\",\"" + R2 + "\",\"" + R3 + "\"],\"pairs\":["
                + "{\"leftId\":\"" + L1 + "\",\"rightId\":\"" + R2 + "\"},"
                + "{\"leftId\":\"" + L2 + "\",\"rightId\":\"" + R1 + "\"}]}";
    }

    @Test
    void normalizeKeepsOnlyWhitelistedShape() {
        JsonNode in = json(full().replace("{\"prompt\"", "{\"extra\":1,\"prompt\""));
        JsonNode out = MatchingContent.normalize(in);
        assertEquals(json(full()), out);
        assertFalse(out.has("extra"));
    }

    @Test
    void emptyDraftIsValid() {
        JsonNode out = MatchingContent.normalize(json("{}"));
        assertEquals(0, out.get("leftIds").size());
        assertEquals(0, out.get("pairs").size());
    }

    @Test
    void rejectsInvalidContent() {
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(null));
        assertThrows(IllegalArgumentException.class,
                () -> MatchingContent.normalize(json("{\"leftIds\":[\"nope\"]}")));
        assertThrows(IllegalArgumentException.class,
                () -> MatchingContent.normalize(json("{\"leftIds\":[\"" + L1 + "\",\"" + L1 + "\"]}")));
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(
                json("{\"leftIds\":[\"" + L1 + "\"],\"rightIds\":[\"" + L1 + "\"]}")));
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(
                json("{\"prompt\":\"" + "x".repeat(301) + "\"}")));
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(
                json("{\"explanation\":\"" + "x".repeat(301) + "\"}")));
    }

    @Test
    void rejectsInconsistentPairs() {
        String base = "{\"leftIds\":[\"" + L1 + "\",\"" + L2 + "\"],\"rightIds\":[\"" + R1 + "\",\"" + R2 + "\"],\"pairs\":";
        // unknown right
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(json(base
                + "[{\"leftId\":\"" + L1 + "\",\"rightId\":\"" + R3 + "\"}]}")));
        // right used twice
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(json(base
                + "[{\"leftId\":\"" + L1 + "\",\"rightId\":\"" + R1 + "\"},{\"leftId\":\"" + L2 + "\",\"rightId\":\"" + R1 + "\"}]}")));
        // left paired twice
        assertThrows(IllegalArgumentException.class, () -> MatchingContent.normalize(json(base
                + "[{\"leftId\":\"" + L1 + "\",\"rightId\":\"" + R1 + "\"},{\"leftId\":\"" + L1 + "\",\"rightId\":\"" + R2 + "\"}]}")));
    }

    @Test
    void overTenPerSideIsFull() {
        List<String> ids = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            ids.add("\"" + UUID.randomUUID() + "\"");
        }
        assertThrows(ActivityFullException.class,
                () -> MatchingContent.normalize(json("{\"leftIds\":[" + String.join(",", ids) + "]}")));
        assertThrows(ActivityFullException.class,
                () -> MatchingContent.normalize(json("{\"rightIds\":[" + String.join(",", ids) + "]}")));
    }

    @Test
    void withoutDropsItemsAndTheirPairs() {
        JsonNode stored = MatchingContent.normalize(json(full()));
        JsonNode out = MatchingContent.without(stored, Set.of(R2));
        assertEquals(2, out.get("rightIds").size());
        assertEquals(1, out.get("pairs").size());
        assertEquals(L2.toString(), out.get("pairs").get(0).get("leftId").asText());
        JsonNode out2 = MatchingContent.without(stored, Set.of(L2));
        assertEquals(1, out2.get("leftIds").size());
        assertEquals(1, out2.get("pairs").size());
        assertEquals(3, out2.get("rightIds").size());
    }

    @Test
    void playableNeedsTwoPairedLeftItems() {
        JsonNode stored = MatchingContent.normalize(json(full()));
        assertTrue(MatchingContent.isPlayable(stored, PAGE_ALL));
        // a right item vanished from the page: its left item is unpaired
        List<PageBlock> noR2 = PAGE_ALL.stream().filter(b -> !b.id().equals(R2)).toList();
        assertFalse(MatchingContent.isPlayable(stored, noR2));
        // only one left item left
        List<PageBlock> noL2 = PAGE_ALL.stream().filter(b -> !b.id().equals(L2)).toList();
        assertFalse(MatchingContent.isPlayable(stored, noL2));
        // an unpaired left item
        JsonNode unpaired = MatchingContent.without(stored, Set.of(R1));
        assertFalse(MatchingContent.isPlayable(unpaired, PAGE_ALL));
        // a block of another type is not an item
        List<PageBlock> wrongType = new ArrayList<>(PAGE_ALL);
        wrongType.set(0, block(L1, "TEXT_INPUT"));
        assertFalse(MatchingContent.isPlayable(stored, wrongType));
    }

    @Test
    void checkMatchesByBlockId() {
        JsonNode stored = MatchingContent.normalize(json(full()));
        assertArrayEquals(new boolean[] {true, true},
                MatchingContent.check(stored, PAGE_ALL, Arrays.asList(R2.toString(), R1.toString())));
        assertArrayEquals(new boolean[] {false, true},
                MatchingContent.check(stored, PAGE_ALL, Arrays.asList(R3.toString(), R1.toString())));
        // same right twice: only the correct one is right
        assertArrayEquals(new boolean[] {false, true},
                MatchingContent.check(stored, PAGE_ALL, Arrays.asList(R1.toString(), R1.toString())));
        // unpaired, malformed
        assertArrayEquals(new boolean[] {false, false},
                MatchingContent.check(stored, PAGE_ALL, Arrays.asList(null, "nope")));
    }

    @Test
    void revealAndPublicViewHideTheKey() {
        JsonNode stored = MatchingContent.normalize(json(full()));
        assertEquals(List.of(R2.toString(), R1.toString()), MatchingContent.revealPairs(stored, PAGE_ALL));
        JsonNode pub = MatchingContent.publicView(stored, PAGE_ALL);
        assertEquals("Une", pub.get("prompt").asText());
        assertEquals(2, pub.get("leftIds").size());
        assertEquals(3, pub.get("rightIds").size());
        assertFalse(pub.has("pairs"));
        assertFalse(pub.has("explanation"));
    }
}

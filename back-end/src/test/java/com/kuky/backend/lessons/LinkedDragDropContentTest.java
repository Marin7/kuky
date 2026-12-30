package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.BlockLinks;
import com.kuky.backend.lessons.service.LinkedDragDropContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

class LinkedDragDropContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID I1 = UUID.fromString("11111111-1111-4111-8111-111111111111");
    private static final UUID I2 = UUID.fromString("22222222-2222-4222-8222-222222222222");
    private static final UUID I3 = UUID.fromString("33333333-3333-4333-8333-333333333333");
    private static final UUID T1 = UUID.fromString("aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa");
    private static final UUID T2 = UUID.fromString("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb");

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    private static String content(String items, String targets) {
        return "{\"prompt\":\"Arrastra\",\"explanation\":\"porque\",\"itemIds\":[" + items + "],\"targets\":["
                + targets + "]}";
    }

    private static String q(UUID id) {
        return "\"" + id + "\"";
    }

    private static String target(UUID id, UUID... accepted) {
        List<String> a = new ArrayList<>();
        for (UUID u : accepted) {
            a.add(q(u));
        }
        return "{\"id\":" + q(id) + ",\"acceptedIds\":[" + String.join(",", a) + "]}";
    }

    private static void rejects(String content) {
        assertThrows(IllegalArgumentException.class, () -> LinkedDragDropContent.normalize(json(content)));
    }

    private static PageBlock block(UUID id, String type, String content) throws Exception {
        return new PageBlock(id, UUID.randomUUID(), type, json(content), 0, Instant.now(), Instant.now(),
                null, null, 0, null);
    }

    /** Page with buttons I1..I3 and text boxes T1, T2. */
    private static List<PageBlock> page() throws Exception {
        return List.of(block(I1, "BUTTON", "{}"), block(I2, "BUTTON", "{}"), block(I3, "BUTTON", "{}"),
                block(T1, "TEXT_INPUT", "{}"), block(T2, "TEXT_INPUT", "{}"));
    }

    private static final String FULL = content(q(I1) + "," + q(I2) + "," + q(I3),
            target(T1, I1) + "," + target(T2, I2, I3));

    @Test
    void emptyDraftIsValidAndNormalized() throws Exception {
        JsonNode out = LinkedDragDropContent.normalize(json("{}"));
        assertEquals(json("{\"prompt\":\"\",\"explanation\":\"\",\"itemIds\":[],\"targets\":[]}"), out);
    }

    @Test
    void storesOnlyTheWhitelistedShape_andCleansText() throws Exception {
        JsonNode out = LinkedDragDropContent.normalize(
                json("{\"prompt\":\"  a\\nb  \",\"x\":1,\"itemIds\":[" + q(I1) + "],\"targets\":[{\"id\":" + q(T1)
                        + ",\"acceptedIds\":[" + q(I1) + "],\"y\":2}]}"));
        assertEquals("a b", out.get("prompt").asText());
        assertFalse(out.has("x"));
        assertFalse(out.get("targets").get(0).has("y"));
        assertEquals(q(I1), out.get("targets").get(0).get("acceptedIds").get(0).toString());
    }

    @Test
    void rejectsBadShapes() {
        rejects("[]");
        rejects("{\"itemIds\":\"x\"}");
        rejects("{\"itemIds\":[\"not-a-uuid\"]}");
        rejects("{\"itemIds\":[" + q(I1) + "," + q(I1) + "]}");
        rejects("{\"targets\":[1]}");
        rejects("{\"explanation\":3}");
        rejects("{\"prompt\":\"" + "x".repeat(301) + "\"}");
        rejects("{\"explanation\":\"" + "x".repeat(301) + "\"}");
    }

    @Test
    void acceptedMustBeALinkedItem_andDistinct() {
        rejects(content(q(I1), target(T1, I2)));
        rejects("{\"itemIds\":[" + q(I1) + "],\"targets\":[{\"id\":" + q(T1) + ",\"acceptedIds\":[" + q(I1) + ","
                + q(I1) + "]}]}");
    }

    @Test
    void aBlockCannotBeBothItemAndTarget_orTargetTwice() {
        rejects(content(q(I1), target(I1)));
        rejects(content(q(I1), target(T1) + "," + target(T1)));
    }

    @Test
    void overTenItemsOrTargets_isActivityFull() {
        List<String> items = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            items.add(q(UUID.randomUUID()));
        }
        assertThrows(ActivityFullException.class, () -> LinkedDragDropContent.normalize(
                json(content(String.join(",", items), ""))));
        List<String> targets = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            targets.add(target(UUID.randomUUID()));
        }
        assertThrows(ActivityFullException.class, () -> LinkedDragDropContent.normalize(
                json(content("", String.join(",", targets)))));
    }

    @Test
    void tenItemsAndTenTargets_areAccepted() throws Exception {
        List<String> items = new ArrayList<>();
        List<String> targets = new ArrayList<>();
        for (int i = 0; i < 10; i++) {
            items.add(q(UUID.randomUUID()));
            targets.add(target(UUID.randomUUID()));
        }
        JsonNode out = LinkedDragDropContent.normalize(
                json(content(String.join(",", items), String.join(",", targets))));
        assertEquals(10, out.get("itemIds").size());
        assertEquals(10, out.get("targets").size());
    }

    @Test
    void playableNeedsTwoItems_aTarget_andAnAcceptedItemPerTarget() throws Exception {
        List<PageBlock> page = page();
        assertTrue(LinkedDragDropContent.isPlayable(LinkedDragDropContent.normalize(json(FULL)), page));
        assertFalse(LinkedDragDropContent.isPlayable(LinkedDragDropContent.normalize(
                json(content(q(I1), target(T1, I1)))), page));
        assertFalse(LinkedDragDropContent.isPlayable(LinkedDragDropContent.normalize(
                json(content(q(I1) + "," + q(I2), ""))), page));
        assertFalse(LinkedDragDropContent.isPlayable(LinkedDragDropContent.normalize(
                json(content(q(I1) + "," + q(I2), target(T1, I1) + "," + target(T2)))), page));
    }

    @Test
    void blocksThatNoLongerExistDoNotCount() throws Exception {
        JsonNode stored = LinkedDragDropContent.normalize(json(FULL));
        List<PageBlock> noT2 = page().stream().filter(b -> !b.id().equals(T2)).toList();
        assertEquals(List.of(T1), LinkedDragDropContent.existingTargets(stored, noT2));
        List<PageBlock> noItems = page().stream().filter(b -> !"BUTTON".equals(b.type())).toList();
        assertFalse(LinkedDragDropContent.isPlayable(stored, noItems));
    }

    @Test
    void matches_isByBlockId_perTarget_andItemsSitInOneTargetOnly() throws Exception {
        JsonNode stored = LinkedDragDropContent.normalize(json(FULL));
        List<PageBlock> page = page();
        assertTrue(LinkedDragDropContent.matches(stored, page, List.of(I1.toString(), I2.toString())));
        assertTrue(LinkedDragDropContent.matches(stored, page, List.of(I1.toString(), I3.toString())));
        assertFalse(LinkedDragDropContent.matches(stored, page, List.of(I2.toString(), I1.toString())));
        assertFalse(LinkedDragDropContent.matches(stored, page, java.util.Arrays.asList(I1.toString(), null)));
        assertFalse(LinkedDragDropContent.matches(stored, page, List.of(I1.toString(), "nope")));
        assertFalse(LinkedDragDropContent.matches(stored, page, List.of(I1.toString(), UUID.randomUUID().toString())));
        // an item accepted by two targets still counts only once
        JsonNode shared = LinkedDragDropContent.normalize(json(content(q(I1) + "," + q(I2),
                target(T1, I1) + "," + target(T2, I1, I2))));
        assertFalse(LinkedDragDropContent.matches(shared, page, List.of(I1.toString(), I1.toString())));
        assertTrue(LinkedDragDropContent.matches(shared, page, List.of(I1.toString(), I2.toString())));
    }

    @Test
    void instant_isKeptOnlyWhenOn_andTravelsToVisitors() throws Exception {
        JsonNode on = LinkedDragDropContent.normalize(json(FULL.replaceFirst("\\{", "{\"instant\":true,")));
        assertTrue(on.get("instant").asBoolean());
        assertTrue(LinkedDragDropContent.without(on, Set.of(I3)).get("instant").asBoolean());
        assertTrue(LinkedDragDropContent.publicView(on, page()).get("instant").asBoolean());
        assertFalse(LinkedDragDropContent.normalize(
                json(FULL.replaceFirst("\\{", "{\"instant\":false,"))).has("instant"));
    }

    @Test
    void results_areRightOrWrongPerTarget() throws Exception {
        JsonNode stored = LinkedDragDropContent.normalize(json(FULL));
        assertEquals(List.of(true, false), LinkedDragDropContent.results(stored, page(),
                java.util.Arrays.asList(I1.toString(), null)));
        assertEquals(List.of(false, true), LinkedDragDropContent.results(stored, page(),
                List.of("nope", I3.toString())));
    }

    @Test
    void publicView_hasOnlyPromptAndTargetIds() throws Exception {
        JsonNode view = LinkedDragDropContent.publicView(LinkedDragDropContent.normalize(json(FULL)), page());
        assertEquals(json("{\"prompt\":\"Arrastra\",\"targetIds\":[" + q(T1) + "," + q(T2) + "]}"), view);
    }

    @Test
    void without_dropsItemsAcceptedEntriesAndTargets() throws Exception {
        JsonNode stored = LinkedDragDropContent.normalize(json(FULL));
        JsonNode out = LinkedDragDropContent.without(stored, Set.of(I3, T1));
        assertEquals(List.of(I1, I2), LinkedDragDropContent.itemIds(out));
        assertEquals(List.of(T2), LinkedDragDropContent.targetIds(out));
        assertEquals(List.of(I2), LinkedDragDropContent.acceptedIds(out, T2));
        assertEquals("porque", out.get("explanation").asText());
    }

    @Test
    void blockLinks_coversBothActivityKinds() throws Exception {
        UUID drag = UUID.randomUUID();
        UUID act = UUID.randomUUID();
        UUID extra = UUID.randomUUID();
        List<PageBlock> all = new ArrayList<>(page());
        all.add(block(extra, "BUTTON", "{}"));
        all.add(block(drag, "DRAG_DROP_LINKED", FULL));
        all.add(block(act, "ACTIVITY", "{\"answerIds\":[" + q(extra) + "]}"));
        var map = BlockLinks.linkMap(all);
        assertEquals(new BlockLinks.Link(drag, BlockLinks.Role.ITEM), map.get(I1));
        assertEquals(new BlockLinks.Link(drag, BlockLinks.Role.TARGET), map.get(T2));
        assertEquals(new BlockLinks.Link(act, BlockLinks.Role.ANSWER), map.get(extra));
    }
}

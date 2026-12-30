package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.PageBlock;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

class PageBlockPublicContentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static PageBlock block(String type, String content) throws Exception {
        return new PageBlock(UUID.randomUUID(), UUID.randomUUID(), type, M.readTree(content), 0,
                Instant.now(), Instant.now(), null, null, 0, null);
    }

    @Test
    void activityHidesAnswerAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("ACTIVITY",
                "{\"prompt\":\"P\",\"explanation\":\"porque\",\"answerIds\":[\"" + UUID.randomUUID()
                        + "\"],\"correctButtonId\":\"" + UUID.randomUUID() + "\"}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"P\"}"), pub);
        assertFalse(pub.has("correctButtonId"));
        assertFalse(pub.has("explanation"));
        assertFalse(pub.has("answerIds"));
        assertTrue(b.viewContent().has("answerIds"));
        assertTrue(b.viewContent().has("correctButtonId"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void fillAnswerHidesAnswersAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("FILL_ANSWER",
                "{\"prompt\":\"Yo ___\",\"answers\":[\"soy\"],\"explanation\":\"ser\"}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Yo ___\"}"), pub);
        assertFalse(pub.has("answers"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("answers"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void multiBlankHidesBlanksAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("MULTI_BLANK",
                "{\"prompt\":\"Yo ___\",\"blanks\":[{\"acceptedAnswers\":[\"soy\"]}],\"explanation\":\"ser\"}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Yo ___\"}"), pub);
        assertFalse(pub.has("blanks"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("blanks"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void classifyHidesAssignmentsAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("CLASSIFY",
                "{\"prompt\":\"Clasifica\",\"explanation\":\"ok\",\"categoryIds\":[],\"items\":[]}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Clasifica\"}"), pub);
        assertFalse(pub.has("items"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("items"));
        assertTrue(b.viewContent().has("categoryIds"));
    }

    @Test
    void sortHidesOrderAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("SORT", "{\"prompt\":\"Ordena\",\"explanation\":\"ok\",\"itemIds\":[]}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Ordena\"}"), pub);
        assertFalse(pub.has("itemIds"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("itemIds"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void findErrorsHidesMarksCorrectionsAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("FIND_ERRORS",
                "{\"prompt\":\"Encuentra\",\"explanation\":\"ok\",\"items\":[]}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Encuentra\"}"), pub);
        assertFalse(pub.has("items"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("items"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void matchingHidesPairsAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("MATCHING",
                "{\"prompt\":\"Une\",\"explanation\":\"ok\",\"leftIds\":[],\"rightIds\":[],\"pairs\":[]}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Une\"}"), pub);
        assertFalse(pub.has("pairs"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("pairs"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void conversationsShowOnlyTheirPrompt_andAdminsGetTheVersionOfEveryClip() throws Exception {
        for (String type : new String[] {"CHAT", "SCENE"}) {
            conversationShowsOnlyItsPrompt(type);
        }
    }

    private static void conversationShowsOnlyItsPrompt(String type) throws Exception {
        String clip = UUID.randomUUID().toString();
        JsonNode stored = M.readTree("{\"prompt\":\"P\",\"explanation\":\"E\",\"contact\":\"Lucía\",\"messages\":["
                + "{\"text\":\"\",\"audioId\":\"" + clip + "\",\"reply\":{\"kind\":\"TEXT\",\"answers\":[\"Hola\"]}},"
                + "{\"text\":\"Adiós\",\"audioId\":null,\"reply\":null}]}");
        JsonNode before = stored.deepCopy();
        PageBlock b = new PageBlock(UUID.randomUUID(), UUID.randomUUID(), type, stored, 0, Instant.now(),
                Instant.now(), null, null, 0, null, null, null, null, null, null, null, java.util.Map.of(clip, 4));
        assertEquals(M.readTree("{\"prompt\":\"P\"}"), b.publicContent());
        assertEquals(4, b.viewContent().path("messages").get(0).path("audioVersion").asInt());
        assertFalse(b.viewContent().path("messages").get(1).has("audioVersion"));
        assertEquals(before, stored, "stored content is not modified");
    }

    @Test
    void otherTypesAreUnchanged() throws Exception {
        for (String type : new String[] {"TEXT", "BUTTON", "TEXT_INPUT", "GROUP"}) {
            PageBlock b = block(type, "{\"label\":\"x\"}");
            assertSame(b.viewContent(), b.publicContent());
        }
    }

    @Test
    void linkedDragDropHidesItemsAcceptedAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("DRAG_DROP_LINKED",
                "{\"prompt\":\"P\",\"explanation\":\"porque\",\"itemIds\":[\"" + UUID.randomUUID()
                        + "\"],\"targets\":[{\"id\":\"" + UUID.randomUUID() + "\",\"acceptedIds\":[]}]}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"P\"}"), pub);
        assertFalse(pub.has("itemIds"));
        assertFalse(pub.has("targets"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("targets"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void flipCardIsNotSecret_andGetsItsPicturesOnBothSides() throws Exception {
        UUID front = UUID.randomUUID();
        UUID back = UUID.randomUUID();
        PageBlock b = new PageBlock(UUID.randomUUID(), UUID.randomUUID(), "FLIP_CARD",
                M.readTree("{\"front\":{\"kind\":\"IMAGE\",\"alt\":\"Un gato\",\"label\":\"\"},"
                        + "\"back\":{\"kind\":\"IMAGE\",\"alt\":\"El gato\"},\"color\":\"primary\",\"size\":\"LARGE\"}"),
                0, Instant.now(), Instant.now(), null, null, 0, null, front, 3, back, null);
        JsonNode pub = b.publicContent();
        assertEquals(b.viewContent(), pub);
        assertEquals(front.toString(), pub.path("front").path("imageId").asText());
        assertEquals(3, pub.path("front").path("version").asInt());
        assertEquals(back.toString(), pub.path("back").path("imageId").asText());
        assertEquals(1, pub.path("back").path("version").asInt());
        assertFalse(b.content().path("front").has("imageId"), "stored content is not modified");
    }

    @Test
    void flipCardWithTextBackHasNoImageFields() throws Exception {
        PageBlock b = block("FLIP_CARD", "{\"front\":{\"kind\":\"ICON\",\"icon\":\"star\",\"label\":\"¿Qué es?\"},"
                + "\"back\":{\"kind\":\"TEXT\",\"text\":\"Un verbo\"},\"color\":\"blue\",\"size\":\"SMALL\"}");
        assertEquals(b.content(), b.publicContent());
        assertFalse(b.publicContent().path("back").has("imageId"));
    }

    /** Spec 097: texts, pictures and text boxes show their clip like buttons do. */
    @Test
    void itemsWithAClipCarryItInTheirPublicContent_withoutTouchingTheStoredOne() throws Exception {
        UUID clip = UUID.randomUUID();
        UUID picture = UUID.randomUUID();
        for (String[] c : new String[][]{
                {"TEXT", "{\"type\":\"doc\",\"content\":[]}"},
                {"TEXT_INPUT", "{\"label\":\"Nombre\"}"},
                {"IMAGE", "{\"alt\":\"gato\",\"caption\":\"\"}"}}) {
            JsonNode stored = M.readTree(c[1]);
            UUID imageId = "IMAGE".equals(c[0]) ? picture : null;
            PageBlock with = new PageBlock(UUID.randomUUID(), UUID.randomUUID(), c[0], stored, 0,
                    Instant.now(), Instant.now(), imageId, 3, 0, null, null, null, null, null, clip, 2);
            assertEquals(clip.toString(), with.publicContent().path("audioId").asText(), c[0]);
            assertEquals(2, with.publicContent().path("audioVersion").asInt(), c[0]);
            assertEquals(M.readTree(c[1]), stored, c[0]);
            PageBlock without = new PageBlock(UUID.randomUUID(), UUID.randomUUID(), c[0], stored, 0,
                    Instant.now(), Instant.now(), imageId, 3, 0, null);
            assertFalse(without.publicContent().has("audioId"), c[0]);
            assertFalse(without.publicContent().has("audioVersion"), c[0]);
        }
    }
}

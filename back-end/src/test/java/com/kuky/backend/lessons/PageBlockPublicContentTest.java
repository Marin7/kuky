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
    void trueFalseHidesCorrectValueAndExplanationFromThePublic_butNotFromAdmins() throws Exception {
        PageBlock b = block("TRUE_FALSE",
                "{\"prompt\":\"Madrid es la capital\",\"correct\":false,\"explanation\":\"porque\"}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Madrid es la capital\"}"), pub);
        assertFalse(pub.has("correct"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("correct"));
        assertTrue(b.viewContent().has("explanation"));
    }

    @Test
    void dragDropExposesOnlyPromptAndChips_neverAcceptedChipsOrExplanation() throws Exception {
        PageBlock b = block("DRAG_DROP",
                "{\"prompt\":\"Yo ___ estudiante\",\"bank\":[{\"id\":\"c1\",\"label\":\"soy\"},"
                        + "{\"id\":\"c2\",\"label\":\"eres\"}],\"blanks\":[{\"correctBankIds\":[\"c1\"]}],"
                        + "\"explanation\":\"porque\"}");
        JsonNode pub = b.publicContent();
        assertEquals(M.readTree("{\"prompt\":\"Yo ___ estudiante\",\"bank\":[{\"id\":\"c1\",\"label\":\"soy\"},"
                + "{\"id\":\"c2\",\"label\":\"eres\"}],\"bankReusable\":false}"), pub);
        assertFalse(pub.has("blanks"));
        assertFalse(pub.has("explanation"));
        assertTrue(b.viewContent().has("blanks"));
        assertTrue(b.viewContent().has("explanation"));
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
}

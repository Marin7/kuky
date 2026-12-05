package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.FillAnswerContent;
import org.junit.jupiter.api.Test;

class FillAnswerContentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    private static JsonNode ok(String content) throws Exception {
        return FillAnswerContent.normalize(json(content), false);
    }

    private static void rejects(String content) {
        assertThrows(IllegalArgumentException.class, () -> FillAnswerContent.normalize(json(content), false));
    }

    @Test
    void validContentRoundTrips_unknownKeysDropped() throws Exception {
        JsonNode out = ok("{\"prompt\":\" Yo ___ estudiante \",\"answers\":[\"soy\",\"fui\"],"
                + "\"explanation\":\"Verbo ser.\",\"extra\":1}");
        assertEquals(json("{\"prompt\":\"Yo ___ estudiante\",\"answers\":[\"soy\",\"fui\"],"
                + "\"explanation\":\"Verbo ser.\"}"), out);
    }

    @Test
    void promptIsRequiredAndLimited() throws Exception {
        rejects("{\"prompt\":\"  \",\"answers\":[\"a\"]}");
        rejects("{\"answers\":[\"a\"]}");
        ok("{\"prompt\":\"" + "x".repeat(300) + "\",\"answers\":[\"a\"]}");
        rejects("{\"prompt\":\"" + "x".repeat(301) + "\",\"answers\":[\"a\"]}");
    }

    @Test
    void answersAreLimited() throws Exception {
        rejects("{\"prompt\":\"P\",\"answers\":[]}");
        rejects("{\"prompt\":\"P\"}");
        rejects("{\"prompt\":\"P\",\"answers\":[\"a\",\"b\",\"c\",\"d\",\"e\",\"f\"]}");
        ok("{\"prompt\":\"P\",\"answers\":[\"a\",\"b\",\"c\",\"d\",\"e\"]}");
        rejects("{\"prompt\":\"P\",\"answers\":[\"   \"]}");
        rejects("{\"prompt\":\"P\",\"answers\":[\"" + "x".repeat(101) + "\"]}");
        ok("{\"prompt\":\"P\",\"answers\":[\"" + "x".repeat(100) + "\"]}");
        rejects("{\"prompt\":\"P\",\"answers\":[1]}");
        rejects("{\"prompt\":\"P\",\"answers\":\"soy\"}");
    }

    @Test
    void emptyAnswersAllowedOnlyForTheDraft() throws Exception {
        JsonNode draft = FillAnswerContent.normalize(json("{\"prompt\":\"P\",\"answers\":[]}"), true);
        assertEquals(0, draft.get("answers").size());
        assertFalse(FillAnswerContent.isPlayable(draft));
    }

    @Test
    void duplicatesIgnoringCaseAndSpacesAreStoredOnce_firstSpellingKept() throws Exception {
        JsonNode out = ok("{\"prompt\":\"P\",\"answers\":[\"Soy\",\" SOY \",\"so y\",\"yo  soy\",\"yo soy\"]}");
        assertEquals(json("[\"Soy\",\"so y\",\"yo soy\"]"), out.get("answers"));
    }

    @Test
    void explanationIsOptionalTextAndLimited() throws Exception {
        assertEquals("", ok("{\"prompt\":\"P\",\"answers\":[\"a\"]}").get("explanation").asText());
        rejects("{\"prompt\":\"P\",\"answers\":[\"a\"],\"explanation\":5}");
        rejects("{\"prompt\":\"P\",\"answers\":[\"a\"],\"explanation\":\"" + "x".repeat(301) + "\"}");
    }

    @Test
    void nonObjectContentRejected() {
        assertThrows(IllegalArgumentException.class, () -> FillAnswerContent.normalize(null, false));
        assertThrows(IllegalArgumentException.class,
                () -> FillAnswerContent.normalize(M.createArrayNode(), false));
    }

    @Test
    void matchingIgnoresCaseAndExtraSpaces() throws Exception {
        JsonNode c = ok("{\"prompt\":\"P\",\"answers\":[\"soy\",\"yo soy\"]}");
        assertTrue(FillAnswerContent.matches(c, "soy"));
        assertTrue(FillAnswerContent.matches(c, "Soy"));
        assertTrue(FillAnswerContent.matches(c, "  SOY "));
        assertTrue(FillAnswerContent.matches(c, "yo   soy"));
        assertFalse(FillAnswerContent.matches(c, "so y"));
        assertFalse(FillAnswerContent.matches(c, "estoy"));
        assertFalse(FillAnswerContent.matches(c, ""));
        assertFalse(FillAnswerContent.matches(c, "   "));
        assertFalse(FillAnswerContent.matches(c, null));
    }

    @Test
    void matchingKeepsAccentsAndPunctuation() throws Exception {
        JsonNode c = ok("{\"prompt\":\"P\",\"answers\":[\"está\",\"soy\"]}");
        assertTrue(FillAnswerContent.matches(c, "ESTÁ"));
        assertFalse(FillAnswerContent.matches(c, "esta"));
        assertFalse(FillAnswerContent.matches(c, "soy."));
    }

    @Test
    void composedAndDecomposedAccentsMatch() throws Exception {
        JsonNode c = ok("{\"prompt\":\"P\",\"answers\":[\"café\"]}");
        assertTrue(FillAnswerContent.matches(c, "café"));
        assertTrue(FillAnswerContent.matches(c, "CAFÉ"));
    }

    @Test
    void typedTextOver500CharactersIsSimplyWrong() throws Exception {
        JsonNode c = ok("{\"prompt\":\"P\",\"answers\":[\"a\"]}");
        assertFalse(FillAnswerContent.matches(c, "a" + " ".repeat(600)));
    }

    @Test
    void firstAnswerExplanationAndPlayable() throws Exception {
        JsonNode c = ok("{\"prompt\":\"P\",\"answers\":[\"uno\",\"dos\"],\"explanation\":\"porque\"}");
        assertEquals("uno", FillAnswerContent.firstAnswer(c));
        assertEquals("porque", FillAnswerContent.explanation(c));
        assertTrue(FillAnswerContent.isPlayable(c));
    }
}

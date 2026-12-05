package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.TrueFalseContent;
import org.junit.jupiter.api.Test;

class TrueFalseContentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    private static JsonNode ok(String content) throws Exception {
        return TrueFalseContent.normalize(json(content), false);
    }

    private static void rejects(String content) {
        assertThrows(IllegalArgumentException.class, () -> TrueFalseContent.normalize(json(content), false));
    }

    @Test
    void validContentRoundTrips_unknownKeysDropped() throws Exception {
        JsonNode out = ok("{\"prompt\":\" Madrid es la capital \",\"correct\":true,"
                + "\"explanation\":\"Desde 1561.\",\"extra\":1}");
        assertEquals(json("{\"prompt\":\"Madrid es la capital\",\"correct\":true,"
                + "\"explanation\":\"Desde 1561.\"}"), out);
    }

    @Test
    void promptIsRequiredAndLimited() throws Exception {
        rejects("{\"prompt\":\"  \",\"correct\":true}");
        rejects("{\"correct\":true}");
        rejects("{\"prompt\":\"" + "x".repeat(301) + "\",\"correct\":true}");
        assertEquals(300, ok("{\"prompt\":\"" + "x".repeat(300) + "\",\"correct\":false}")
                .get("prompt").asText().length());
    }

    @Test
    void correctMustBeABoolean_nullOnlyAsADraft() throws Exception {
        assertTrue(ok("{\"prompt\":\"P\",\"correct\":true}").get("correct").asBoolean());
        assertFalse(ok("{\"prompt\":\"P\",\"correct\":false}").get("correct").asBoolean());
        rejects("{\"prompt\":\"P\"}");
        rejects("{\"prompt\":\"P\",\"correct\":null}");
        rejects("{\"prompt\":\"P\",\"correct\":\"true\"}");
        rejects("{\"prompt\":\"P\",\"correct\":1}");
        JsonNode draft = TrueFalseContent.normalize(json("{\"prompt\":\"P\"}"), true);
        assertTrue(draft.get("correct").isNull());
        assertFalse(TrueFalseContent.isPlayable(draft));
        assertThrows(IllegalArgumentException.class,
                () -> TrueFalseContent.normalize(json("{\"prompt\":\"P\",\"correct\":\"yes\"}"), true));
    }

    @Test
    void explanationIsOptionalTextOnlyAndLimited() throws Exception {
        assertEquals("", ok("{\"prompt\":\"P\",\"correct\":true}").get("explanation").asText());
        rejects("{\"prompt\":\"P\",\"correct\":true,\"explanation\":5}");
        rejects("{\"prompt\":\"P\",\"correct\":true,\"explanation\":\"" + "x".repeat(301) + "\"}");
        assertEquals(300, ok("{\"prompt\":\"P\",\"correct\":true,\"explanation\":\"" + "x".repeat(300) + "\"}")
                .get("explanation").asText().length());
    }

    @Test
    void contentMustBeAnObject() {
        assertThrows(IllegalArgumentException.class, () -> TrueFalseContent.normalize(null, false));
        rejects("[]");
        rejects("\"x\"");
    }

    @Test
    void matchesComparesTheChoiceWithTheCorrectValue() throws Exception {
        JsonNode isTrue = ok("{\"prompt\":\"P\",\"correct\":true}");
        JsonNode isFalse = ok("{\"prompt\":\"P\",\"correct\":false}");
        assertTrue(TrueFalseContent.matches(isTrue, true));
        assertFalse(TrueFalseContent.matches(isTrue, false));
        assertTrue(TrueFalseContent.matches(isFalse, false));
        assertFalse(TrueFalseContent.matches(isFalse, true));
        assertTrue(TrueFalseContent.isPlayable(isTrue));
        assertTrue(TrueFalseContent.isPlayable(isFalse));
    }
}

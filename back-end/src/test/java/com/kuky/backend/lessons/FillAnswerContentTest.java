package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.FillAnswerContent;
import java.time.Instant;
import java.util.List;
import java.util.Set;
import java.util.UUID;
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
        assertEquals(json("{\"prompt\":\"Yo ___ estudiante\",\"inputId\":null,\"answers\":[\"soy\",\"fui\"],"
                + "\"explanation\":\"Verbo ser.\"}"), out);
    }

    @Test
    void promptIsOptionalAndLimited() throws Exception {
        ok("{\"prompt\":\"  \",\"answers\":[\"a\"]}");
        ok("{\"answers\":[\"a\"]}");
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
        assertFalse(FillAnswerContent.isPlayable(draft, java.util.List.of()));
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
    void firstAnswerAndExplanation() throws Exception {
        JsonNode c = ok("{\"prompt\":\"P\",\"answers\":[\"uno\",\"dos\"],\"explanation\":\"porque\"}");
        assertEquals("uno", FillAnswerContent.firstAnswer(c));
        assertEquals("porque", FillAnswerContent.explanation(c));
    }

    private static PageBlock block(UUID id, String type) {
        return new PageBlock(id, UUID.randomUUID(), type, M.createObjectNode(), 0,
                Instant.now(), Instant.now(), null, null, 0, null);
    }

    @Test
    void playableNeedsAnswersAndAnExistingLinkedTextInput() throws Exception {
        UUID input = UUID.randomUUID();
        JsonNode c = ok("{\"prompt\":\"\",\"inputId\":\"" + input + "\",\"answers\":[\"a\"]}");
        assertEquals(input, FillAnswerContent.inputId(c));
        assertTrue(FillAnswerContent.isPlayable(c, List.of(block(input, "TEXT_INPUT"))));
        assertFalse(FillAnswerContent.isPlayable(c, List.of(block(input, "BUTTON"))));
        assertFalse(FillAnswerContent.isPlayable(c, List.of()));
        JsonNode unlinked = ok("{\"prompt\":\"P\",\"answers\":[\"a\"]}");
        assertEquals(null, FillAnswerContent.inputId(unlinked));
        assertFalse(FillAnswerContent.isPlayable(unlinked, List.of(block(input, "TEXT_INPUT"))));
    }

    @Test
    void inputIdMustBeAUuid_andWithoutClearsIt() throws Exception {
        rejects("{\"prompt\":\"P\",\"inputId\":\"nope\",\"answers\":[\"a\"]}");
        rejects("{\"prompt\":\"P\",\"inputId\":5,\"answers\":[\"a\"]}");
        UUID input = UUID.randomUUID();
        JsonNode c = ok("{\"prompt\":\"P\",\"inputId\":\"" + input + "\",\"answers\":[\"a\"]}");
        assertEquals(null, FillAnswerContent.inputId(FillAnswerContent.without(c, Set.of(input))));
        assertEquals(input, FillAnswerContent.inputId(FillAnswerContent.without(c, Set.of(UUID.randomUUID()))));
    }
}

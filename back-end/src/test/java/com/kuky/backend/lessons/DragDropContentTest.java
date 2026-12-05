package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.DragDropContent;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import org.junit.jupiter.api.Test;

class DragDropContentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static final String TWO_BLANKS = "{\"prompt\":\"Yo ___ estudiante y ella ___ profesora\","
            + "\"bank\":[{\"id\":\"c1\",\"label\":\"soy\"},{\"id\":\"c2\",\"label\":\"es\"},"
            + "{\"id\":\"c3\",\"label\":\"eres\"}],"
            + "\"blanks\":[{\"correctBankIds\":[\"c1\"]},{\"correctBankIds\":[\"c2\"]}],"
            + "\"explanation\":\"Ser.\"}";

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    private static JsonNode ok(String content) throws Exception {
        return DragDropContent.normalize(json(content), false);
    }

    private static void rejects(String content) {
        assertThrows(IllegalArgumentException.class, () -> DragDropContent.normalize(json(content), false));
    }

    private static String content(String prompt, String bank, String blanks, String explanation) {
        return "{\"prompt\":\"" + prompt + "\",\"bank\":" + bank + ",\"blanks\":" + blanks
                + ",\"explanation\":\"" + explanation + "\"}";
    }

    private static String repeat(String s, int n) {
        return s.repeat(n);
    }

    private static String bankOf(int n) {
        List<String> chips = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            chips.add("{\"id\":\"c" + i + "\",\"label\":\"w" + i + "\"}");
        }
        return "[" + String.join(",", chips) + "]";
    }

    private static List<String> ids(String... ids) {
        return Arrays.asList(ids);
    }

    @Test
    void validContentRoundTrips_unknownKeysDropped() throws Exception {
        JsonNode out = ok(TWO_BLANKS.replace("\"explanation\":\"Ser.\"", "\"explanation\":\" Ser. \",\"extra\":1"));
        assertEquals(json(TWO_BLANKS), out);
    }

    @Test
    void promptLengthAndBlankCount() throws Exception {
        String chip = "[{\"id\":\"a\",\"label\":\"x\"}]";
        String one = "[{\"correctBankIds\":[\"a\"]}]";
        rejects(content("", chip, one, ""));
        rejects(content("sin huecos", chip, one, ""));
        rejects(content("cuatro ____ guiones", chip, one, ""));
        ok(content("un ___ hueco", chip, one, ""));
        // 500 characters is the limit (including the blank token); 501 is refused.
        ok(content(repeat("a", 497) + "___", chip, one, ""));
        rejects(content(repeat("a", 498) + "___", chip, one, ""));
        String tenBlanks = repeat("x ___ ", 10);
        String tenAccepted = "[" + String.join(",", java.util.Collections.nCopies(10, "{\"correctBankIds\":[\"a\"]}")) + "]";
        ok(content(tenBlanks, chip, tenAccepted, ""));
        String elevenAccepted = "[" + String.join(",", java.util.Collections.nCopies(11, "{\"correctBankIds\":[\"a\"]}")) + "]";
        rejects(content(repeat("x ___ ", 11), chip, elevenAccepted, ""));
    }

    @Test
    void bankLimitsAndChipRules() throws Exception {
        String one = "[{\"correctBankIds\":[\"c0\"]}]";
        rejects(content("a ___", "[]", "[{\"correctBankIds\":[]}]", ""));
        ok(content("a ___", bankOf(30), one, ""));
        rejects(content("a ___", bankOf(31), one, ""));
        rejects(content("a ___", "[{\"id\":\"c0\",\"label\":\"\"}]", one, ""));
        ok(content("a ___", "[{\"id\":\"c0\",\"label\":\"" + repeat("a", 40) + "\"}]", one, ""));
        rejects(content("a ___", "[{\"id\":\"c0\",\"label\":\"" + repeat("a", 41) + "\"}]", one, ""));
        rejects(content("a ___", "[{\"id\":\"c0\",\"label\":\"x\"},{\"id\":\"c0\",\"label\":\"y\"}]", one, ""));
        rejects(content("a ___", "[{\"id\":\"bad id!\",\"label\":\"x\"}]", one, ""));
        rejects(content("a ___", "[{\"id\":\"\",\"label\":\"x\"}]", one, ""));
        // The same label on two chips is fine: chips are distinct by id.
        ok(content("a ___", "[{\"id\":\"c0\",\"label\":\"x\"},{\"id\":\"c1\",\"label\":\"x\"}]", one, ""));
    }

    @Test
    void blanksMustMatchThePromptAndTheBank() throws Exception {
        String bank = bankOf(3);
        rejects(content("a ___ b ___", bank, "[{\"correctBankIds\":[\"c0\"]}]", ""));
        rejects(content("a ___", bank, "[{\"correctBankIds\":[\"c0\"]},{\"correctBankIds\":[\"c1\"]}]", ""));
        rejects(content("a ___", bank, "[{\"correctBankIds\":[]}]", ""));
        rejects(content("a ___", bank, "[{\"correctBankIds\":[\"nope\"]}]", ""));
        rejects(content("a ___", bank, "[{\"correctBankIds\":[\"c0\",\"c0\"]}]", ""));
        rejects(content("a ___", bank, "[{\"correctBankIds\":[1]}]", ""));
        rejects("{\"prompt\":\"a ___\",\"bank\":" + bank + "}");
        // 10 accepted chips is the limit.
        String bank11 = bankOf(11);
        String ten = "[{\"correctBankIds\":[" + ids("c0", "c1", "c2", "c3", "c4", "c5", "c6", "c7", "c8", "c9")
                .stream().map(i -> "\"" + i + "\"").reduce((x, y) -> x + "," + y).get() + "]}]";
        ok(content("a ___", bank11, ten, ""));
        String eleven = ten.replace("\"c9\"]", "\"c9\",\"c10\"]");
        rejects(content("a ___", bank11, eleven, ""));
        // A chip accepted by two blanks (reusable bank) is fine.
        ok(content("a ___ b ___", "[{\"id\":\"c0\",\"label\":\"x\"}]",
                "[{\"correctBankIds\":[\"c0\"]},{\"correctBankIds\":[\"c0\"]}]", ""));
    }

    @Test
    void explanationRules() throws Exception {
        String bank = "[{\"id\":\"c0\",\"label\":\"x\"}]";
        String one = "[{\"correctBankIds\":[\"c0\"]}]";
        assertEquals("", ok("{\"prompt\":\"a ___\",\"bank\":" + bank + ",\"blanks\":" + one + "}")
                .path("explanation").asText("missing"));
        ok(content("a ___", bank, one, repeat("e", 300)));
        rejects(content("a ___", bank, one, repeat("e", 301)));
        rejects("{\"prompt\":\"a ___\",\"bank\":" + bank + ",\"blanks\":" + one + ",\"explanation\":5}");
    }

    @Test
    void draftIsAllowedOnlyWhenAsked() throws Exception {
        String draft = "{\"prompt\":\"Completa la frase: ___\",\"bank\":[],\"blanks\":[{\"correctBankIds\":[]}],"
                + "\"explanation\":\"\"}";
        JsonNode out = DragDropContent.normalize(json(draft), true);
        assertEquals(json(draft), out);
        assertFalse(DragDropContent.isPlayable(out));
        rejects(draft);
        // Even a draft needs a prompt with 1-10 blanks and ids that exist.
        assertThrows(IllegalArgumentException.class,
                () -> DragDropContent.normalize(json("{\"prompt\":\"sin hueco\",\"bank\":[],\"blanks\":[]}"), true));
    }

    @Test
    void playableBankReusableAndMatching() throws Exception {
        JsonNode stored = ok(TWO_BLANKS);
        assertTrue(DragDropContent.isPlayable(stored));
        assertFalse(DragDropContent.bankReusable(stored));
        assertEquals(2, DragDropContent.blankCount(stored));

        assertTrue(DragDropContent.matches(stored, ids("c1", "c2")));
        assertFalse(DragDropContent.matches(stored, ids("c2", "c1")));
        assertFalse(DragDropContent.matches(stored, ids("c1", "c3")));
        assertFalse(DragDropContent.matches(stored, Arrays.asList("c1", null)));
        assertFalse(DragDropContent.matches(stored, ids("c1", "unknown")));
        assertFalse(DragDropContent.matches(stored, ids("c1")));
        assertFalse(DragDropContent.matches(stored, ids("c1", "c2", "c3")));
        assertFalse(DragDropContent.matches(stored, null));

        JsonNode reusable = ok(content("a ___ y ___", "[{\"id\":\"c0\",\"label\":\"el\"},{\"id\":\"c1\",\"label\":\"la\"}]",
                "[{\"correctBankIds\":[\"c0\",\"c1\"]},{\"correctBankIds\":[\"c0\"]}]", ""));
        assertTrue(DragDropContent.bankReusable(reusable));
        assertTrue(DragDropContent.matches(reusable, ids("c0", "c0")));
        assertTrue(DragDropContent.matches(reusable, ids("c1", "c0")));
        assertFalse(DragDropContent.matches(reusable, ids("c0", "c1")));
    }

    @Test
    void matchingIsByChipIdNotLabel() throws Exception {
        JsonNode stored = ok(content("a ___", "[{\"id\":\"c0\",\"label\":\"x\"},{\"id\":\"c1\",\"label\":\"x\"}]",
                "[{\"correctBankIds\":[\"c0\"]}]", ""));
        assertTrue(DragDropContent.matches(stored, ids("c0")));
        assertFalse(DragDropContent.matches(stored, ids("c1")));
    }

    @Test
    void publicViewHasNoAcceptedChipsAndNoExplanation() throws Exception {
        JsonNode pub = DragDropContent.publicView(ok(TWO_BLANKS));
        assertEquals(json("{\"prompt\":\"Yo ___ estudiante y ella ___ profesora\","
                + "\"bank\":[{\"id\":\"c1\",\"label\":\"soy\"},{\"id\":\"c2\",\"label\":\"es\"},"
                + "{\"id\":\"c3\",\"label\":\"eres\"}],\"bankReusable\":false}"), pub);
        assertFalse(pub.has("blanks"));
        assertFalse(pub.has("explanation"));
    }

    @Test
    void notPlayableWhenABlankHasNoAcceptedChip() throws Exception {
        JsonNode half = json("{\"prompt\":\"a ___ b ___\",\"bank\":[{\"id\":\"c0\",\"label\":\"x\"}],"
                + "\"blanks\":[{\"correctBankIds\":[\"c0\"]},{\"correctBankIds\":[]}],\"explanation\":\"\"}");
        assertFalse(DragDropContent.isPlayable(half));
        assertFalse(DragDropContent.isPlayable(null));
    }

    private static final String IMG1 = "11111111-1111-4111-8111-111111111111";
    private static final String IMG2 = "22222222-2222-4222-8222-222222222222";

    private static String pictureContent(String prompt, String blanks) {
        return "{\"prompt\":\"" + prompt + "\",\"bank\":[{\"id\":\"c1\",\"label\":\"Buenos días\"},"
                + "{\"id\":\"c2\",\"label\":\"Buenas tardes\"},{\"id\":\"c3\",\"label\":\"Buen día\"}],"
                + "\"blanks\":" + blanks + ",\"explanation\":\"\"}";
    }

    private static final String TWO_PICTURES = "[{\"correctBankIds\":[\"c1\"],\"imageId\":\"" + IMG1
            + "\",\"alt\":\" sol \"},{\"correctBankIds\":[\"c2\"],\"imageId\":\"" + IMG2 + "\"}]";

    @Test
    void pictureLayout_hasNoBlankTokensInTheText_andTheTextIsOptional() throws Exception {
        JsonNode out = ok(pictureContent("", TWO_PICTURES));
        assertTrue(DragDropContent.isPictures(out));
        assertEquals(2, DragDropContent.blankCount(out));
        assertEquals(" ".isEmpty() ? "" : "sol", out.path("blanks").get(0).path("alt").asText());
        assertEquals("", out.path("blanks").get(1).path("alt").asText());
        assertEquals(List.of(java.util.UUID.fromString(IMG1), java.util.UUID.fromString(IMG2)),
                DragDropContent.imageIds(out));
        assertTrue(DragDropContent.isPlayable(out));
        // An instruction without blank tokens is fine too.
        ok(pictureContent("Arrastra cada saludo a su imagen.", TWO_PICTURES));
    }

    @Test
    void pictureLayout_isAllOrNothing_andValidatesTheImageIds() throws Exception {
        rejects(pictureContent("", "[{\"correctBankIds\":[\"c1\"],\"imageId\":\"" + IMG1
                + "\"},{\"correctBankIds\":[\"c2\"]}]"));
        rejects(pictureContent("", "[{\"correctBankIds\":[\"c1\"],\"imageId\":\"nope\"}]"));
        rejects(pictureContent("", "[{\"correctBankIds\":[\"c1\"],\"imageId\":5}]"));
        rejects(pictureContent("", "[{\"correctBankIds\":[\"c1\"],\"imageId\":\"" + IMG1
                + "\",\"alt\":\"" + "x".repeat(201) + "\"}]"));
        rejects(pictureContent("", "[{\"correctBankIds\":[],\"imageId\":\"" + IMG1 + "\"}]"));
        // 10 pictures is the limit.
        String one = "{\"correctBankIds\":[\"c1\"],\"imageId\":\"" + IMG1 + "\"}";
        ok(pictureContent("", "[" + String.join(",", java.util.Collections.nCopies(10, one)) + "]"));
        rejects(pictureContent("", "[" + String.join(",", java.util.Collections.nCopies(11, one)) + "]"));
        // The text layout still needs its blanks.
        rejects(pictureContent("", "[{\"correctBankIds\":[\"c1\"]}]"));
    }

    @Test
    void pictureLayout_matchesByPictureOrder_andNeverLeaksAnswers() throws Exception {
        JsonNode stored = ok(pictureContent("", TWO_PICTURES));
        assertTrue(DragDropContent.matches(stored, ids("c1", "c2")));
        assertFalse(DragDropContent.matches(stored, ids("c2", "c1")));
        assertFalse(DragDropContent.matches(stored, ids("c1")));
        JsonNode pub = DragDropContent.publicView(stored);
        assertFalse(pub.has("blanks"));
        assertFalse(pub.has("explanation"));
        com.fasterxml.jackson.databind.node.ObjectNode withVersions = (com.fasterxml.jackson.databind.node.ObjectNode)
                DragDropContent.withPictures(stored, (com.fasterxml.jackson.databind.node.ObjectNode) pub,
                        java.util.Map.of(java.util.UUID.fromString(IMG1), 3));
        assertEquals(2, withVersions.path("pictures").size());
        assertEquals(3, withVersions.path("pictures").get(0).path("version").asInt());
        assertEquals(1, withVersions.path("pictures").get(1).path("version").asInt());
        assertFalse(withVersions.path("pictures").get(0).has("correctBankIds"));
        assertFalse(withVersions.has("blanks"));
    }

    @Test
    void textLayout_hasNoPictures() throws Exception {
        JsonNode stored = ok(TWO_BLANKS);
        assertFalse(DragDropContent.isPictures(stored));
        assertTrue(DragDropContent.imageIds(stored).isEmpty());
        JsonNode pub = DragDropContent.publicView(stored);
        assertFalse(DragDropContent.withPictures(stored, (com.fasterxml.jackson.databind.node.ObjectNode) pub,
                java.util.Map.of()).has("pictures"));
    }
}

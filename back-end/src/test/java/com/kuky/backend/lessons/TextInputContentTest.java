package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.TextInputContent;
import org.junit.jupiter.api.Test;

class TextInputContentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    @Test
    void validLabelRoundTrips() throws Exception {
        assertEquals(json("{\"label\":\"Tu respuesta\"}"),
                TextInputContent.normalize(json("{\"label\":\"Tu respuesta\"}")));
    }

    @Test
    void missingNullEmptyOrWhitespaceLabelBecomesEmpty() throws Exception {
        JsonNode empty = json("{\"label\":\"\"}");
        assertEquals(empty, TextInputContent.normalize(null));
        assertEquals(empty, TextInputContent.normalize(json("{}")));
        assertEquals(empty, TextInputContent.normalize(json("{\"label\":null}")));
        assertEquals(empty, TextInputContent.normalize(json("{\"label\":5}")));
        assertEquals(empty, TextInputContent.normalize(json("{\"label\":\"   \"}")));
    }

    @Test
    void labelIsTrimmedAndControlCharsStripped() throws Exception {
        assertEquals("a b c",
                TextInputContent.normalize(json("{\"label\":\"  a\\nb\\u0007 c\"}"))
                        .get("label").asText());
    }

    @Test
    void limitIs100Characters() throws Exception {
        String ok = "x".repeat(100);
        assertEquals(ok, TextInputContent.normalize(
                json("{\"label\":\"" + ok + "\"}")).get("label").asText());
        assertThrows(IllegalArgumentException.class, () -> TextInputContent.normalize(
                json("{\"label\":\"" + "x".repeat(101) + "\"}")));
    }

    @Test
    void extraKeysDroppedAndMarkupKeptAsText() throws Exception {
        JsonNode out = TextInputContent.normalize(
                json("{\"label\":\"<b>x</b>\",\"color\":\"red\",\"foo\":1}"));
        assertEquals(json("{\"label\":\"<b>x</b>\"}"), out);
    }
}

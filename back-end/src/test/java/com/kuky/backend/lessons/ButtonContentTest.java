package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.ButtonContent;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class ButtonContentTest {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private static JsonNode json(String s) {
        try {
            return MAPPER.readTree(s);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static JsonNode content(String label, String color, String size) {
        return MAPPER.createObjectNode().put("label", label).put("color", color).put("size", size);
    }

    @Test
    void validContent_roundTrips() {
        JsonNode out = ButtonContent.normalize(content("Empezar", "green", "LARGE"));
        assertEquals("Empezar", out.get("label").asText());
        assertEquals("green", out.get("color").asText());
        assertEquals("LARGE", out.get("size").asText());
        assertEquals(3, out.size());
    }

    @Test
    void label_isTrimmed_andControlCharactersCleaned() {
        JsonNode out = ButtonContent.normalize(content("  Hola\n\tmundo\u0007  ", "primary", "MEDIUM"));
        assertEquals("Hola  mundo", out.get("label").asText());
    }

    @Test
    void label_markupIsKeptAsText() {
        JsonNode out = ButtonContent.normalize(content("<b>x</b>", "primary", "SMALL"));
        assertEquals("<b>x</b>", out.get("label").asText());
    }

    @Test
    void label_lengthBounds() {
        assertEquals(40, ButtonContent.normalize(content("a".repeat(40), "red", "SMALL"))
                .get("label").asText().length());
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("a".repeat(41), "red", "SMALL")));
    }

    @Test
    void label_emptyBlankMissingOrNotText_rejected() {
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("", "primary", "MEDIUM")));
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("   \n ", "primary", "MEDIUM")));
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(json("{\"color\":\"primary\",\"size\":\"MEDIUM\"}")));
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(json("{\"label\":5,\"color\":\"primary\",\"size\":\"MEDIUM\"}")));
        assertThrows(IllegalArgumentException.class, () -> ButtonContent.normalize(null));
    }

    @Test
    void everyPaletteColorAndSize_accepted() {
        for (String color : ButtonContent.COLORS) {
            assertEquals(color, ButtonContent.normalize(content("x", color, "MEDIUM")).get("color").asText());
        }
        for (String size : ButtonContent.SIZES) {
            assertEquals(size, ButtonContent.normalize(content("x", "primary", size)).get("size").asText());
        }
    }

    @Test
    void unknownColorOrSize_rejected() {
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("x", "purple", "MEDIUM")));
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("x", "#ff0000", "MEDIUM")));
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("x", "primary", "medium")));
        assertThrows(IllegalArgumentException.class,
                () -> ButtonContent.normalize(content("x", "primary", "HUGE")));
    }

    @Test
    void extraKeys_areDropped() {
        JsonNode out = ButtonContent.normalize(
                json("{\"label\":\"x\",\"color\":\"blue\",\"size\":\"SMALL\",\"href\":\"javascript:1\"}"));
        assertEquals(3, out.size());
        assertEquals(false, out.has("href"));
    }
}

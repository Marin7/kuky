package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.util.List;

/**
 * Whitelist normalizer for BUTTON block content. Rebuilds the content from scratch so only a
 * plain-text label, a palette color id and a size id can ever be stored. Pure (no Spring).
 *
 * <p>The color and size ids are mirrored in {@code front-end/src/lib/pageBlocks.ts}
 * ({@code BUTTON_COLORS}, {@code BUTTON_SIZES}) — keep them identical.
 */
public final class ButtonContent {

    public static final int MAX_LABEL_LENGTH = 40;
    public static final List<String> COLORS =
            List.of("primary",
                    "red-pale", "orange-pale", "amber-pale", "yellow-pale", "lime-pale", "green-pale", "turquoise-pale",
                    "sky-pale", "blue-pale", "violet-pale", "pink-pale", "coral-pale", "slate-pale",
                    "red-faded", "orange-faded", "amber-faded", "yellow-faded", "lime-faded", "green-faded", "turquoise-faded",
                    "sky-faded", "blue-faded", "violet-faded", "pink-faded", "coral-faded", "slate-faded",
                    "red-bright", "orange", "amber", "yellow", "lime", "green-bright", "turquoise",
                    "sky", "blue-bright", "violet-bright", "pink-bright", "coral", "slate-bright",
                    "red", "orange-dark", "amber-dark", "yellow-dark", "lime-dark", "green", "turquoise-dark",
                    "sky-dark", "blue", "violet", "pink", "coral-dark", "slate");
    public static final List<String> SIZES = List.of("SMALL", "MEDIUM", "LARGE");

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private ButtonContent() {}

    /** Returns exactly {@code {label, color, size}}; any invalid value is an IllegalArgumentException. */
    public static JsonNode normalize(JsonNode content) {
        String label = cleanLabel(content == null ? null : content.get("label"));
        String color = oneOf(content == null ? null : content.get("color"), COLORS,
                "Color de botón no válido.");
        String size = oneOf(content == null ? null : content.get("size"), SIZES,
                "Tamaño de botón no válido.");
        ObjectNode node = MAPPER.createObjectNode();
        node.put("label", label);
        node.put("color", color);
        node.put("size", size);
        return node;
    }

    private static String cleanLabel(JsonNode value) {
        String raw = value == null || !value.isTextual() ? "" : value.asText();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(' ');
            } else if (!Character.isISOControl(c)) {
                sb.append(c);
            }
        }
        String label = sb.toString().trim();
        if (label.isEmpty()) {
            throw new IllegalArgumentException("La etiqueta del botón no puede estar vacía.");
        }
        if (label.length() > MAX_LABEL_LENGTH) {
            throw new IllegalArgumentException(
                    "La etiqueta del botón no puede superar los " + MAX_LABEL_LENGTH + " caracteres.");
        }
        return label;
    }

    private static String oneOf(JsonNode value, List<String> allowed, String message) {
        if (value == null || !value.isTextual() || !allowed.contains(value.asText())) {
            throw new IllegalArgumentException(message);
        }
        return value.asText();
    }
}

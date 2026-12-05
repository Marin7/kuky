package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

/**
 * Whitelist normalizer for TEXT_INPUT block content. Rebuilds the content from scratch so only an
 * optional plain-text label can ever be stored. Pure (no Spring).
 *
 * <p>The label limit is mirrored in {@code front-end/src/lib/pageBlocks.ts}
 * ({@code TEXT_INPUT_LABEL_MAX_LENGTH}) — keep them identical.
 */
public final class TextInputContent {

    public static final int MAX_LABEL_LENGTH = 100;

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private TextInputContent() {}

    /** Returns exactly {@code {label}}; a label over the limit is an IllegalArgumentException. */
    public static JsonNode normalize(JsonNode content) {
        JsonNode value = content == null ? null : content.get("label");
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
        if (label.length() > MAX_LABEL_LENGTH) {
            throw new IllegalArgumentException(
                    "La etiqueta no puede superar los " + MAX_LABEL_LENGTH + " caracteres.");
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("label", label);
        return node;
    }
}

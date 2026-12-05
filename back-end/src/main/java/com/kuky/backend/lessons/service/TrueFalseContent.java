package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

/**
 * Whitelist normalizer and matcher for TRUE_FALSE block content:
 * {@code {prompt, correct, explanation}}. The visitor picks Verdadero or Falso; the choice is right
 * when it equals {@code correct}. {@code correct} is {@code null} only on a freshly created draft,
 * which visitors cannot see. Pure (no Spring).
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code TRUE_FALSE_*}) — keep
 * them identical.
 */
public final class TrueFalseContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private TrueFalseContent() {}

    /**
     * Returns exactly {@code {prompt, correct, explanation}}; anything invalid is a 422. A missing
     * {@code correct} is accepted only when {@code allowDraft} (the freshly created block).
     */
    public static JsonNode normalize(JsonNode content, boolean allowDraft) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la actividad no es válido.");
        }
        String prompt = clean(text(content, "prompt"));
        if (prompt.isEmpty()) {
            throw new IllegalArgumentException("La afirmación no puede estar vacía.");
        }
        if (prompt.length() > MAX_PROMPT_LENGTH) {
            throw new IllegalArgumentException(
                    "La afirmación no puede superar los " + MAX_PROMPT_LENGTH + " caracteres.");
        }
        JsonNode rawExplanation = content.get("explanation");
        if (rawExplanation != null && !rawExplanation.isNull() && !rawExplanation.isTextual()) {
            throw new IllegalArgumentException("La explicación debe ser texto.");
        }
        String explanation = clean(text(content, "explanation"));
        if (explanation.length() > MAX_EXPLANATION_LENGTH) {
            throw new IllegalArgumentException(
                    "La explicación no puede superar los " + MAX_EXPLANATION_LENGTH + " caracteres.");
        }
        JsonNode rawCorrect = content.get("correct");
        boolean missing = rawCorrect == null || rawCorrect.isNull();
        if (!missing && !rawCorrect.isBoolean()) {
            throw new IllegalArgumentException("La respuesta correcta debe ser verdadero o falso.");
        }
        if (missing && !allowDraft) {
            throw new IllegalArgumentException("Indica si la afirmación es verdadera o falsa.");
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        if (missing) {
            node.putNull("correct");
        } else {
            node.put("correct", rawCorrect.asBoolean());
        }
        node.put("explanation", explanation);
        return node;
    }

    /** Whether {@code choice} is the stored correct value. */
    public static boolean matches(JsonNode stored, boolean choice) {
        JsonNode correct = stored.path("correct");
        return correct.isBoolean() && correct.asBoolean() == choice;
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** Visitors can play it once the teacher has marked it true or false. */
    public static boolean isPlayable(JsonNode stored) {
        return stored != null && stored.path("correct").isBoolean();
    }

    private static String text(JsonNode content, String field) {
        JsonNode value = content == null ? null : content.get(field);
        return value == null || !value.isTextual() ? "" : value.asText();
    }

    /** Control characters removed ({@code \n \r \t} become spaces), then trimmed. */
    private static String clean(String raw) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(' ');
            } else if (!Character.isISOControl(c)) {
                sb.append(c);
            }
        }
        return sb.toString().trim();
    }
}

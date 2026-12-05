package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.List;
import java.util.UUID;

/**
 * Whitelist normalizer for ACTIVITY block content: {@code {prompt, explanation, correctButtonId}}
 * ({@code prompt} is optional: the question may live in text blocks above).
 * An activity is a container whose children are its answer buttons; {@code correctButtonId} names
 * the child that is right (or null while the teacher has not chosen). Pure (no Spring); that the
 * id really is a child is checked by the service, which knows the children.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code ACTIVITY_*}) —
 * keep them identical.
 */
public final class ActivityContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MIN_ANSWERS = 2;
    public static final int MAX_ANSWERS = 4;

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private ActivityContent() {}

    /** Returns exactly {@code {prompt, explanation, correctButtonId}}; anything invalid is a 422. */
    public static JsonNode normalize(JsonNode content) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la actividad no es válido.");
        }
        String prompt = clean(text(content, "prompt"));
        if (prompt.length() > MAX_PROMPT_LENGTH) {
            throw new IllegalArgumentException(
                    "La pregunta no puede superar los " + MAX_PROMPT_LENGTH + " caracteres.");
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
        JsonNode rawCorrect = content.get("correctButtonId");
        String correct = null;
        if (rawCorrect != null && !rawCorrect.isNull()) {
            try {
                correct = rawCorrect.isTextual() ? UUID.fromString(rawCorrect.asText()).toString() : null;
            } catch (IllegalArgumentException e) {
                correct = null;
            }
            if (correct == null) {
                throw new IllegalArgumentException("La respuesta correcta no es válida.");
            }
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.put("explanation", explanation);
        if (correct == null) {
            node.putNull("correctButtonId");
        } else {
            node.put("correctButtonId", correct);
        }
        return node;
    }

    /** The stored correct button id, or null. */
    public static UUID correctButtonId(JsonNode stored) {
        JsonNode v = stored == null ? null : stored.get("correctButtonId");
        return v == null || !v.isTextual() ? null : UUID.fromString(v.asText());
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /**
     * Whether visitors can play it: at least {@link #MIN_ANSWERS} answer buttons and a correct one
     * among them. Anything less stays hidden from the public lesson.
     */
    public static boolean isPlayable(JsonNode stored, List<PageBlock> answers) {
        UUID correct = correctButtonId(stored);
        return answers.size() >= MIN_ANSWERS && correct != null
                && answers.stream().anyMatch(a -> a.id().equals(correct));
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

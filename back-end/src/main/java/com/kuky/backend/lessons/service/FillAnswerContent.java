package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.text.Normalizer;
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Whitelist normalizer and matcher for FILL_ANSWER block content:
 * {@code {prompt, answers, explanation}}. The visitor types an answer; it is right when it equals one
 * of the accepted answers after {@link #matchKey}: trimmed, whitespace runs collapsed, Unicode NFC,
 * lower-cased. Accents and punctuation are significant. Pure (no Spring).
 *
 * <p>The limits and the matching rule are mirrored in {@code front-end/src/lib/pageBlocks.ts}
 * ({@code FILL_ANSWER_*}, {@code normalizeAnswer}) — keep them identical.
 */
public final class FillAnswerContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_ANSWER_LENGTH = 100;
    public static final int MAX_ANSWERS = 5;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    /** Typed text longer than this is simply wrong (no hint about the answer length). */
    public static final int MAX_TYPED_LENGTH = 500;

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private FillAnswerContent() {}

    /**
     * Returns exactly {@code {prompt, answers, explanation}}; anything invalid is a 422. Zero answers
     * are accepted only when {@code allowEmptyAnswers} (the freshly created draft).
     */
    public static JsonNode normalize(JsonNode content, boolean allowEmptyAnswers) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la actividad no es válido.");
        }
        String prompt = clean(text(content, "prompt"));
        if (prompt.isEmpty()) {
            throw new IllegalArgumentException("La pregunta no puede estar vacía.");
        }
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
        JsonNode rawAnswers = content.get("answers");
        if (rawAnswers == null || rawAnswers.isNull()) {
            rawAnswers = MAPPER.createArrayNode();
        }
        if (!rawAnswers.isArray()) {
            throw new IllegalArgumentException("Las respuestas aceptadas no son válidas.");
        }
        ArrayNode answers = MAPPER.createArrayNode();
        Set<String> seen = new HashSet<>();
        for (JsonNode item : rawAnswers) {
            if (!item.isTextual()) {
                throw new IllegalArgumentException("Las respuestas aceptadas deben ser texto.");
            }
            String answer = clean(item.asText()).replaceAll("\\s+", " ");
            if (answer.isEmpty()) {
                throw new IllegalArgumentException("Una respuesta aceptada no puede estar vacía.");
            }
            if (answer.length() > MAX_ANSWER_LENGTH) {
                throw new IllegalArgumentException(
                        "Una respuesta aceptada no puede superar los " + MAX_ANSWER_LENGTH + " caracteres.");
            }
            if (seen.add(matchKey(answer))) {
                answers.add(answer);
            }
        }
        if (answers.size() > MAX_ANSWERS) {
            throw new IllegalArgumentException(
                    "Una actividad admite como máximo " + MAX_ANSWERS + " respuestas aceptadas.");
        }
        if (answers.isEmpty() && !allowEmptyAnswers) {
            throw new IllegalArgumentException("Añade al menos una respuesta aceptada.");
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.set("answers", answers);
        node.put("explanation", explanation);
        return node;
    }

    /** Trim, collapse whitespace runs to one space, NFC, lower-case (case-insensitive, accent-sensitive). */
    public static String matchKey(String text) {
        String collapsed = text == null ? "" : text.trim().replaceAll("\\s+", " ");
        return Normalizer.normalize(collapsed, Normalizer.Form.NFC).toLowerCase(Locale.ROOT);
    }

    /** Whether {@code typed} equals one of the stored accepted answers. */
    public static boolean matches(JsonNode stored, String typed) {
        if (typed == null || typed.length() > MAX_TYPED_LENGTH) {
            return false;
        }
        String key = matchKey(typed);
        if (key.isEmpty()) {
            return false;
        }
        for (JsonNode answer : stored.path("answers")) {
            if (key.equals(matchKey(answer.asText("")))) {
                return true;
            }
        }
        return false;
    }

    /** The first accepted answer (teacher's order), or {@code ""}. */
    public static String firstAnswer(JsonNode stored) {
        JsonNode answers = stored.path("answers");
        return answers.isArray() && !answers.isEmpty() ? answers.get(0).asText("") : "";
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** Visitors can play it once it has at least one accepted answer. */
    public static boolean isPlayable(JsonNode stored) {
        return stored != null && stored.path("answers").isArray() && !stored.path("answers").isEmpty();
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

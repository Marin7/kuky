package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.model.PageBlock;

import com.kuky.backend.lessons.exception.ActivityFullException;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Whitelist normalizer for ACTIVITY block content:
 * {@code {prompt, explanation, answerIds, correctButtonId}} ({@code prompt} is optional: the
 * question may live in text blocks above), plus {@code soundOnCorrect: true}, stored only when on: the
 * answers show no sound icon and the right one plays its clip when it is chosen.
 * An activity owns no blocks: {@code answerIds} links up to {@link #MAX_ANSWERS} existing BUTTON
 * blocks (spec 074) or IMAGE blocks (spec 088) of the same page, mixed freely, in answer order;
 * {@code correctButtonId} names the linked answer that is right, button or image (or null while the
 * teacher has not chosen) — the key keeps its historical name so stored content needs no migration.
 * Pure (no Spring); that the ids are really answer blocks of this page, unlinked elsewhere, is
 * checked by the service.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code ACTIVITY_*}) —
 * keep them identical.
 */
public final class ActivityContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MIN_ANSWERS = 2;
    public static final int MAX_ANSWERS = 4;

    /** The block types an activity may link as answers (spec 088 added IMAGE). */
    public static final Set<String> ANSWER_TYPES = Set.of("BUTTON", "IMAGE");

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
        List<String> answerIds = new ArrayList<>();
        JsonNode rawAnswers = content.get("answerIds");
        if (rawAnswers != null && !rawAnswers.isNull()) {
            if (!rawAnswers.isArray()) {
                throw new IllegalArgumentException("Las respuestas de la actividad no son válidas.");
            }
            for (JsonNode a : rawAnswers) {
                String id;
                try {
                    id = a.isTextual() ? UUID.fromString(a.asText()).toString() : null;
                } catch (IllegalArgumentException e) {
                    id = null;
                }
                if (id == null) {
                    throw new IllegalArgumentException("Las respuestas de la actividad no son válidas.");
                }
                if (answerIds.contains(id)) {
                    throw new IllegalArgumentException("Una respuesta no puede repetirse.");
                }
                answerIds.add(id);
            }
            if (answerIds.size() > MAX_ANSWERS) {
                throw new ActivityFullException();
            }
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
        var ids = node.putArray("answerIds");
        answerIds.forEach(ids::add);
        if (correct == null) {
            node.putNull("correctButtonId");
        } else {
            node.put("correctButtonId", correct);
        }
        if (isSoundOnCorrect(content)) {
            node.put("soundOnCorrect", true);
        }
        return node;
    }

    /** The stored correct answer id (a button or an image), or null. */
    public static UUID correctButtonId(JsonNode stored) {
        JsonNode v = stored == null ? null : stored.get("correctButtonId");
        return v == null || !v.isTextual() ? null : UUID.fromString(v.asText());
    }

    /** Whether the right answer plays its clip when it is chosen (and no answer shows a sound icon). */
    public static boolean isSoundOnCorrect(JsonNode stored) {
        return stored.path("soundOnCorrect").asBoolean(false);
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** The stored linked answer ids (buttons or images), in order (empty when absent). */
    public static List<UUID> answerIds(JsonNode stored) {
        List<UUID> out = new ArrayList<>();
        JsonNode arr = stored == null ? null : stored.get("answerIds");
        if (arr != null && arr.isArray()) {
            for (JsonNode a : arr) {
                if (a.isTextual()) {
                    out.add(UUID.fromString(a.asText()));
                }
            }
        }
        return out;
    }

    /**
     * The linked answers that still exist as answer blocks ({@link #ANSWER_TYPES}: BUTTON or IMAGE)
     * of {@code pageBlocks}, in answer order.
     */
    public static List<UUID> existingAnswers(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> answerBlocks = new HashSet<>();
        for (PageBlock b : pageBlocks) {
            if (ANSWER_TYPES.contains(b.type())) {
                answerBlocks.add(b.id());
            }
        }
        return answerIds(stored).stream().filter(answerBlocks::contains).toList();
    }

    /**
     * Whether visitors can play it: at least {@link #MIN_ANSWERS} linked answers (that still exist)
     * and a correct one among them. Anything less stays hidden from the public lesson.
     */
    public static boolean isPlayable(JsonNode stored, List<UUID> existingAnswers) {
        UUID correct = correctButtonId(stored);
        return existingAnswers.size() >= MIN_ANSWERS && correct != null
                && existingAnswers.contains(correct);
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

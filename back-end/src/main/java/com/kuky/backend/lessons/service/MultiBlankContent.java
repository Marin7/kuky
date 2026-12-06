package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.learning.ExerciseStructureLimits;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Whitelist normalizer and matcher for MULTI_BLANK block content (spec 076-multi-blank):
 * {@code {prompt, blanks:[{inputId, acceptedAnswers}], explanation}}. The activity owns no blocks: each
 * blank is an existing TEXT_INPUT block of the same page (the box visitors type in, anywhere in the
 * layout — typically beside TEXT blocks that form the sentence) with the answers accepted for it, in
 * check order. A typed value is right when {@link FillAnswerContent#matchKey} equals that of an accepted
 * answer. Pure (no Spring); that the ids are really TEXT_INPUT blocks of this page, unlinked elsewhere,
 * is checked by the service.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code MULTI_BLANK_*}) — keep
 * them identical.
 */
public final class MultiBlankContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_BLANKS = 10;
    public static final int MAX_ACCEPTED_PER_BLANK = ExerciseStructureLimits.MAX_ACCEPTED_PER_BLANK;
    public static final int MAX_ANSWER_LENGTH = 100;
    public static final int MAX_EXPLANATION_LENGTH = 300;

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String INVALID = "Los huecos de la actividad no son válidos.";

    private MultiBlankContent() {}

    /** One linked box and what it accepts. */
    public record Blank(UUID inputId, List<String> acceptedAnswers) {}

    /**
     * Returns exactly {@code {prompt, blanks, explanation}}; anything invalid is a 422 (409 when over
     * {@link #MAX_BLANKS}). No blank at all is accepted only when {@code allowEmpty} (the fresh draft).
     */
    public static JsonNode normalize(JsonNode content, boolean allowEmpty) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la actividad no es válido.");
        }
        String prompt = text(content, "prompt").strip();
        if (prompt.length() > MAX_PROMPT_LENGTH) {
            throw new IllegalArgumentException(
                    "La instrucción no puede superar los " + MAX_PROMPT_LENGTH + " caracteres.");
        }
        JsonNode rawExplanation = content.get("explanation");
        if (rawExplanation != null && !rawExplanation.isNull() && !rawExplanation.isTextual()) {
            throw new IllegalArgumentException("La explicación debe ser texto.");
        }
        String explanation = text(content, "explanation").strip();
        if (explanation.length() > MAX_EXPLANATION_LENGTH) {
            throw new IllegalArgumentException(
                    "La explicación no puede superar los " + MAX_EXPLANATION_LENGTH + " caracteres.");
        }
        JsonNode rawBlanks = content.get("blanks");
        if (rawBlanks == null || rawBlanks.isNull()) {
            rawBlanks = MAPPER.createArrayNode();
        }
        if (!rawBlanks.isArray()) {
            throw new IllegalArgumentException(INVALID);
        }
        if (rawBlanks.size() > MAX_BLANKS) {
            throw new ActivityFullException(
                    "Una actividad no puede tener más de " + MAX_BLANKS + " huecos.");
        }
        if (rawBlanks.isEmpty() && !allowEmpty) {
            throw new IllegalArgumentException("Vincula al menos un cuadro de texto como hueco.");
        }
        ArrayNode blanks = MAPPER.createArrayNode();
        Set<String> seen = new HashSet<>();
        for (JsonNode raw : rawBlanks) {
            JsonNode id = raw == null ? null : raw.get("inputId");
            if (id == null || !id.isTextual()) {
                throw new IllegalArgumentException(INVALID);
            }
            String inputId;
            try {
                inputId = UUID.fromString(id.asText()).toString();
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException(INVALID);
            }
            if (!seen.add(inputId)) {
                throw new IllegalArgumentException("Un cuadro de texto no puede repetirse como hueco.");
            }
            ObjectNode blank = MAPPER.createObjectNode();
            blank.put("inputId", inputId);
            blank.set("acceptedAnswers", normalizeAnswers(raw.get("acceptedAnswers")));
            blanks.add(blank);
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.set("blanks", blanks);
        node.put("explanation", explanation);
        return node;
    }

    private static ArrayNode normalizeAnswers(JsonNode list) {
        if (list == null || !list.isArray()) {
            throw new IllegalArgumentException("Cada hueco necesita al menos una respuesta aceptada.");
        }
        ArrayNode answers = MAPPER.createArrayNode();
        Set<String> seen = new HashSet<>();
        for (JsonNode item : list) {
            if (!item.isTextual()) {
                throw new IllegalArgumentException("Las respuestas aceptadas deben ser texto.");
            }
            String answer = item.asText().strip().replaceAll("\\s+", " ");
            if (answer.isEmpty()) {
                throw new IllegalArgumentException("Una respuesta aceptada no puede estar vacía.");
            }
            if (answer.length() > MAX_ANSWER_LENGTH) {
                throw new IllegalArgumentException(
                        "Una respuesta aceptada no puede superar los " + MAX_ANSWER_LENGTH + " caracteres.");
            }
            if (seen.add(FillAnswerContent.matchKey(answer))) {
                answers.add(answer);
            }
        }
        if (answers.isEmpty()) {
            throw new IllegalArgumentException("Cada hueco necesita al menos una respuesta aceptada.");
        }
        if (answers.size() > MAX_ACCEPTED_PER_BLANK) {
            throw new IllegalArgumentException(
                    "Un hueco admite como máximo " + MAX_ACCEPTED_PER_BLANK + " respuestas aceptadas.");
        }
        return answers;
    }

    /** All stored blanks, in order (even those whose box no longer exists). */
    public static List<Blank> blanks(JsonNode stored) {
        List<Blank> out = new ArrayList<>();
        JsonNode list = stored == null ? null : stored.get("blanks");
        if (list == null || !list.isArray()) {
            return out;
        }
        for (JsonNode raw : list) {
            UUID id = uuid(raw.get("inputId"));
            if (id == null) {
                continue;
            }
            List<String> answers = new ArrayList<>();
            for (JsonNode a : raw.path("acceptedAnswers")) {
                answers.add(a.asText(""));
            }
            out.add(new Blank(id, answers));
        }
        return out;
    }

    /** The linked box ids, in order. */
    public static List<UUID> inputIds(JsonNode stored) {
        return blanks(stored).stream().map(Blank::inputId).toList();
    }

    /** The blanks whose TEXT_INPUT block still exists on the page, in order. */
    public static List<Blank> existingBlanks(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> inputs = new HashSet<>();
        for (PageBlock b : pageBlocks) {
            if ("TEXT_INPUT".equals(b.type())) {
                inputs.add(b.id());
            }
        }
        return blanks(stored).stream().filter(b -> inputs.contains(b.inputId())).toList();
    }

    /** The ids of the existing linked boxes, in check order. */
    public static List<UUID> existingInputIds(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return existingBlanks(stored, pageBlocks).stream().map(Blank::inputId).toList();
    }

    /** Playable: at least one linked box still exists (every stored blank has an answer by construction). */
    public static boolean isPlayable(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return stored != null && !existingBlanks(stored, pageBlocks).isEmpty();
    }

    /** The content with every blank whose box is in {@code removed} dropped; same instance when none. */
    public static JsonNode without(JsonNode stored, Set<UUID> removed) {
        if (inputIds(stored).stream().noneMatch(removed::contains)) {
            return stored;
        }
        ObjectNode node = ((ObjectNode) stored).deepCopy();
        ArrayNode kept = MAPPER.createArrayNode();
        for (JsonNode raw : stored.path("blanks")) {
            UUID id = uuid(raw.get("inputId"));
            if (id == null || !removed.contains(id)) {
                kept.add(raw);
            }
        }
        node.set("blanks", kept);
        return node;
    }

    /** Per-box result for the typed values (one per existing blank); empty or over-long text is wrong. */
    public static List<Boolean> check(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> typed) {
        List<Blank> existing = existingBlanks(stored, pageBlocks);
        List<Boolean> results = new ArrayList<>();
        for (int i = 0; i < existing.size(); i++) {
            results.add(matches(existing.get(i).acceptedAnswers(), typed.get(i)));
        }
        return results;
    }

    private static boolean matches(List<String> accepted, String typed) {
        if (typed == null || typed.length() > FillAnswerContent.MAX_TYPED_LENGTH) {
            return false;
        }
        String key = FillAnswerContent.matchKey(typed);
        if (key.isEmpty()) {
            return false;
        }
        return accepted.stream().anyMatch(a -> key.equals(FillAnswerContent.matchKey(a)));
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** What visitors get: the instruction and the ids of the existing boxes in check order — never answers. */
    public static JsonNode publicView(JsonNode stored, Collection<PageBlock> pageBlocks) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        ArrayNode ids = node.putArray("blankIds");
        existingInputIds(stored, pageBlocks).forEach(i -> ids.add(i.toString()));
        return node;
    }

    private static UUID uuid(JsonNode n) {
        try {
            return n != null && n.isTextual() ? UUID.fromString(n.asText()) : null;
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static String text(JsonNode content, String field) {
        JsonNode value = content == null ? null : content.get(field);
        return value == null || !value.isTextual() ? "" : value.asText();
    }
}

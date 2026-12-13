package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Whitelist normalizer and checker for FIND_ERRORS block content (spec 089):
 * {@code {prompt, explanation, items:[{id, wrong, correction}]}}. The activity owns no blocks: each item links an
 * existing BUTTON, TEXT or IMAGE block of the same page and says whether it is an error; a wrong item may carry
 * a correction shown once the activity is solved or revealed. Items are judged by <b>block identity</b>, never by
 * content: the same word can be right in one place and wrong in another. Pure (no Spring); that the ids are
 * really such blocks of this page, unlinked elsewhere, is checked by the service.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code FIND_ERRORS_*}) and the check in
 * {@code front-end/src/lib/findErrorsActivity.ts} — keep them identical.
 */
public final class FindErrorsContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MAX_CORRECTION_LENGTH = 100;
    public static final int MIN_ITEMS = 2;
    public static final int MAX_ITEMS = 20;

    /** The block types that can be items. */
    public static final Set<String> ITEM_TYPES = SortContent.ITEM_TYPES;

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String INVALID = "Los elementos de la actividad no son válidos.";
    private static final String BAD_SELECTION = "Marca tantos elementos como errores hay.";

    private FindErrorsContent() {}

    /** One linked item as stored. */
    private record Item(String id, boolean wrong, String correction) {}

    /** Returns exactly {@code {prompt, explanation, items}}; invalid is a 422 (409 when full). */
    public static JsonNode normalize(JsonNode content) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la actividad no es válido.");
        }
        String prompt = clean(text(content, "prompt"));
        if (prompt.length() > MAX_PROMPT_LENGTH) {
            throw new IllegalArgumentException(
                    "La instrucción no puede superar los " + MAX_PROMPT_LENGTH + " caracteres.");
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
        List<Item> items = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        JsonNode raw = content.get("items");
        if (raw != null && !raw.isNull()) {
            if (!raw.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode n : raw) {
                if (!n.isObject()) {
                    throw new IllegalArgumentException(INVALID);
                }
                String id = uuid(n.get("id"));
                if (!seen.add(id)) {
                    throw new IllegalArgumentException("Un bloque no puede repetirse como elemento.");
                }
                JsonNode rawWrong = n.get("wrong");
                if (rawWrong != null && !rawWrong.isNull() && !rawWrong.isBoolean()) {
                    throw new IllegalArgumentException(INVALID);
                }
                boolean wrong = rawWrong != null && rawWrong.asBoolean(false);
                JsonNode rawCorrection = n.get("correction");
                if (rawCorrection != null && !rawCorrection.isNull() && !rawCorrection.isTextual()) {
                    throw new IllegalArgumentException("La corrección debe ser texto.");
                }
                String correction = collapse(clean(text(n, "correction")));
                if (correction.length() > MAX_CORRECTION_LENGTH) {
                    throw new IllegalArgumentException(
                            "La corrección no puede superar los " + MAX_CORRECTION_LENGTH + " caracteres.");
                }
                if (!wrong && !correction.isEmpty()) {
                    throw new IllegalArgumentException("Solo un elemento marcado como error puede tener corrección.");
                }
                items.add(new Item(id, wrong, correction));
            }
        }
        if (items.size() > MAX_ITEMS) {
            throw new ActivityFullException(
                    "Una actividad de encontrar errores no puede tener más de " + MAX_ITEMS + " elementos.");
        }
        return build(prompt, explanation, items);
    }

    /** The stored content without the {@code removed} blocks (their marks and corrections go with them). */
    public static JsonNode without(JsonNode stored, Set<UUID> removed) {
        List<Item> kept = items(stored).stream()
                .filter(i -> !removed.contains(UUID.fromString(i.id())))
                .toList();
        return build(stored.path("prompt").asText(""), explanation(stored), kept);
    }

    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** Every linked id in the teacher's order, existing or not. */
    public static List<UUID> itemIds(JsonNode stored) {
        return items(stored).stream().map(i -> UUID.fromString(i.id())).toList();
    }

    /** The linked items that still exist as BUTTON/TEXT/IMAGE blocks of {@code pageBlocks}, in page reading order. */
    public static List<UUID> existingItems(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> mine = new HashSet<>(itemIds(stored));
        List<UUID> out = new ArrayList<>();
        for (PageBlock b : SortContent.readingOrder(pageBlocks)) {
            if (mine.contains(b.id()) && ITEM_TYPES.contains(b.type())) {
                out.add(b.id());
            }
        }
        return out;
    }

    /** The existing items marked wrong, in page reading order. */
    public static List<UUID> errorIds(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> wrong = new HashSet<>();
        for (Item i : items(stored)) {
            if (i.wrong()) {
                wrong.add(UUID.fromString(i.id()));
            }
        }
        return existingItems(stored, pageBlocks).stream().filter(wrong::contains).toList();
    }

    /** Playable: at least {@link #MIN_ITEMS} existing items, at least one wrong and at least one correct. */
    public static boolean isPlayable(JsonNode stored, Collection<PageBlock> pageBlocks) {
        int existing = existingItems(stored, pageBlocks).size();
        int errors = errorIds(stored, pageBlocks).size();
        return existing >= MIN_ITEMS && errors >= 1 && errors < existing;
    }

    /**
     * Right/wrong per selected block, in request order: right ⇔ the block is one of the errors. {@code selected}
     * must hold exactly as many distinct existing items as there are errors (else 422). Unselected blocks are
     * never reported on.
     */
    public static boolean[] check(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> selected) {
        List<UUID> existing = existingItems(stored, pageBlocks);
        Set<UUID> errors = new HashSet<>(errorIds(stored, pageBlocks));
        if (selected == null || selected.size() != errors.size()) {
            throw new IllegalArgumentException(BAD_SELECTION);
        }
        List<UUID> given = new ArrayList<>();
        for (String raw : selected) {
            UUID id;
            try {
                id = raw == null ? null : UUID.fromString(raw.trim());
            } catch (IllegalArgumentException e) {
                id = null;
            }
            if (id == null || !existing.contains(id) || given.contains(id)) {
                throw new IllegalArgumentException(BAD_SELECTION);
            }
            given.add(id);
        }
        boolean[] out = new boolean[given.size()];
        for (int i = 0; i < out.length; i++) {
            out[i] = errors.contains(given.get(i));
        }
        return out;
    }

    /** Existing wrong item id → its correction, only non-empty ones, in page reading order. */
    public static Map<String, String> corrections(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Map<UUID, String> byId = new HashMap<>();
        for (Item i : items(stored)) {
            if (i.wrong() && !i.correction().isEmpty()) {
                byId.put(UUID.fromString(i.id()), i.correction());
            }
        }
        Map<String, String> out = new LinkedHashMap<>();
        for (UUID id : errorIds(stored, pageBlocks)) {
            String c = byId.get(id);
            if (c != null) {
                out.put(id.toString(), c);
            }
        }
        return out;
    }

    /** Public content, built from scratch: the instruction, how many errors and the items in reading order. */
    public static JsonNode publicView(JsonNode stored, Collection<PageBlock> pageBlocks) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        node.put("errorCount", errorIds(stored, pageBlocks).size());
        ArrayNode arr = node.putArray("itemIds");
        existingItems(stored, pageBlocks).forEach(i -> arr.add(i.toString()));
        return node;
    }

    private static List<Item> items(JsonNode stored) {
        List<Item> out = new ArrayList<>();
        JsonNode arr = stored == null ? null : stored.get("items");
        if (arr != null && arr.isArray()) {
            for (JsonNode n : arr) {
                JsonNode id = n.get("id");
                if (id != null && id.isTextual()) {
                    out.add(new Item(id.asText(), n.path("wrong").asBoolean(false), n.path("correction").asText("")));
                }
            }
        }
        return out;
    }

    private static JsonNode build(String prompt, String explanation, List<Item> items) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.put("explanation", explanation);
        ArrayNode arr = node.putArray("items");
        for (Item i : items) {
            ObjectNode o = arr.addObject();
            o.put("id", i.id());
            o.put("wrong", i.wrong());
            o.put("correction", i.correction());
        }
        return node;
    }

    private static String uuid(JsonNode n) {
        try {
            if (n != null && n.isTextual()) {
                return UUID.fromString(n.asText()).toString();
            }
        } catch (IllegalArgumentException e) {
            // falls through
        }
        throw new IllegalArgumentException(INVALID);
    }

    private static String text(JsonNode content, String field) {
        JsonNode value = content == null ? null : content.get(field);
        return value == null || !value.isTextual() ? "" : value.asText();
    }

    private static String collapse(String s) {
        return s.replaceAll("\\s+", " ");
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

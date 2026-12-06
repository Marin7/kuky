package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.Collection;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Whitelist normalizer and matcher for MATCHING block content (spec 077):
 * {@code {prompt, explanation, leftIds, rightIds, pairs:[{leftId, rightId}]}}. The activity owns no
 * blocks: {@code leftIds} and {@code rightIds} link up to {@link #MAX_ITEMS} existing BUTTON, TEXT or
 * IMAGE blocks of the same page each (a side may mix types), and {@code pairs} is the strictly
 * one-to-one answer key (each left item at most one right item, each right item at most once; extra
 * right items are distractors). Pure (no Spring); that the ids are really such blocks of this page,
 * unlinked elsewhere, is checked by the service.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code MATCHING_*}) — keep
 * them identical.
 */
public final class MatchingContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MIN_LEFT = 2;
    public static final int MAX_ITEMS = 10;

    /** The block types that can be items. */
    public static final Set<String> ITEM_TYPES = Set.of("BUTTON", "TEXT", "IMAGE");

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String INVALID = "Los elementos de la actividad no son válidos.";

    private MatchingContent() {}

    /** Returns exactly {@code {prompt, explanation, leftIds, rightIds, pairs}}; invalid is a 422 (409 when full). */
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
        List<String> left = idList(content.get("leftIds"));
        List<String> right = idList(content.get("rightIds"));
        if (left.size() > MAX_ITEMS || right.size() > MAX_ITEMS) {
            throw new ActivityFullException(
                    "Una actividad no puede tener más de " + MAX_ITEMS + " elementos por lado.");
        }
        for (String id : left) {
            if (right.contains(id)) {
                throw new IllegalArgumentException("Un bloque no puede estar en los dos lados.");
            }
        }
        Map<String, String> pairs = new LinkedHashMap<>();
        Set<String> usedRight = new HashSet<>();
        JsonNode rawPairs = content.get("pairs");
        if (rawPairs != null && !rawPairs.isNull()) {
            if (!rawPairs.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode p : rawPairs) {
                if (!p.isObject()) {
                    throw new IllegalArgumentException(INVALID);
                }
                String l = uuid(p.get("leftId"));
                String r = uuid(p.get("rightId"));
                if (!left.contains(l) || !right.contains(r)) {
                    throw new IllegalArgumentException(
                            "Cada pareja debe unir un elemento de la izquierda con uno de la derecha.");
                }
                if (pairs.containsKey(l) || !usedRight.add(r)) {
                    throw new IllegalArgumentException("Un elemento no puede tener más de una pareja.");
                }
                pairs.put(l, r);
            }
        }
        // Pairs are stored in left-item order so equal content serialises equally.
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.put("explanation", explanation);
        ArrayNode l = node.putArray("leftIds");
        left.forEach(l::add);
        ArrayNode r = node.putArray("rightIds");
        right.forEach(r::add);
        ArrayNode ps = node.putArray("pairs");
        for (String id : left) {
            if (pairs.containsKey(id)) {
                ObjectNode p = ps.addObject();
                p.put("leftId", id);
                p.put("rightId", pairs.get(id));
            }
        }
        return node;
    }

    /** The stored content without the {@code removed} blocks: gone from both lists, and their pairs dropped. */
    public static JsonNode without(JsonNode stored, Set<UUID> removed) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        node.put("explanation", stored.path("explanation").asText(""));
        ArrayNode l = node.putArray("leftIds");
        leftIds(stored).stream().filter(i -> !removed.contains(i)).forEach(i -> l.add(i.toString()));
        ArrayNode r = node.putArray("rightIds");
        rightIds(stored).stream().filter(i -> !removed.contains(i)).forEach(i -> r.add(i.toString()));
        ArrayNode ps = node.putArray("pairs");
        for (UUID left : leftIds(stored)) {
            UUID right = pairedRight(stored, left);
            if (right != null && !removed.contains(left) && !removed.contains(right)) {
                ObjectNode p = ps.addObject();
                p.put("leftId", left.toString());
                p.put("rightId", right.toString());
            }
        }
        return node;
    }

    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    public static List<UUID> leftIds(JsonNode stored) {
        return ids(stored == null ? null : stored.get("leftIds"));
    }

    public static List<UUID> rightIds(JsonNode stored) {
        return ids(stored == null ? null : stored.get("rightIds"));
    }

    /** The right item paired with {@code leftId}, or null. */
    public static UUID pairedRight(JsonNode stored, UUID leftId) {
        JsonNode arr = stored == null ? null : stored.get("pairs");
        if (arr != null && arr.isArray()) {
            for (JsonNode p : arr) {
                if (leftId.toString().equals(p.path("leftId").asText()) && p.path("rightId").isTextual()) {
                    return UUID.fromString(p.path("rightId").asText());
                }
            }
        }
        return null;
    }

    /** The linked left items that still exist as BUTTON/TEXT/IMAGE blocks of {@code pageBlocks}, in order. */
    public static List<UUID> existingLeft(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return existing(leftIds(stored), pageBlocks);
    }

    /** The linked right items that still exist as BUTTON/TEXT/IMAGE blocks of {@code pageBlocks}, in order. */
    public static List<UUID> existingRight(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return existing(rightIds(stored), pageBlocks);
    }

    private static List<UUID> existing(List<UUID> ids, Collection<PageBlock> pageBlocks) {
        Set<UUID> ofType = new HashSet<>();
        for (PageBlock b : pageBlocks) {
            if (ITEM_TYPES.contains(b.type())) {
                ofType.add(b.id());
            }
        }
        return ids.stream().filter(ofType::contains).toList();
    }

    /**
     * Whether visitors can play it: at least {@link #MIN_LEFT} existing left items, each paired with an
     * existing right item. Anything less stays hidden from the public lesson.
     */
    public static boolean isPlayable(JsonNode stored, Collection<PageBlock> pageBlocks) {
        List<UUID> left = existingLeft(stored, pageBlocks);
        List<UUID> right = existingRight(stored, pageBlocks);
        if (left.size() < MIN_LEFT) {
            return false;
        }
        for (UUID l : left) {
            UUID r = pairedRight(stored, l);
            if (r == null || !right.contains(r)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Right/wrong per existing left item. {@code pairs} has one entry per left item (the caller checks the
     * length); an empty, unknown or malformed entry is simply wrong, and matching is by block id.
     */
    public static boolean[] check(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> pairs) {
        List<UUID> left = existingLeft(stored, pageBlocks);
        boolean[] out = new boolean[left.size()];
        for (int i = 0; i < left.size(); i++) {
            String raw = pairs.get(i);
            UUID given;
            try {
                given = raw == null || raw.isBlank() ? null : UUID.fromString(raw.trim());
            } catch (IllegalArgumentException e) {
                given = null;
            }
            out[i] = given != null && given.equals(pairedRight(stored, left.get(i)));
        }
        return out;
    }

    /** The correct right item per existing left item, in order (for the reveal). */
    public static List<String> revealPairs(JsonNode stored, Collection<PageBlock> pageBlocks) {
        List<String> out = new ArrayList<>();
        for (UUID l : existingLeft(stored, pageBlocks)) {
            out.add(pairedRight(stored, l).toString());
        }
        return out;
    }

    /** Public content, built from scratch: the instruction and the existing item ids in order. */
    public static JsonNode publicView(JsonNode stored, Collection<PageBlock> pageBlocks) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        ArrayNode l = node.putArray("leftIds");
        existingLeft(stored, pageBlocks).forEach(i -> l.add(i.toString()));
        ArrayNode r = node.putArray("rightIds");
        existingRight(stored, pageBlocks).forEach(i -> r.add(i.toString()));
        return node;
    }

    private static List<String> idList(JsonNode arr) {
        List<String> out = new ArrayList<>();
        if (arr == null || arr.isNull()) {
            return out;
        }
        if (!arr.isArray()) {
            throw new IllegalArgumentException(INVALID);
        }
        for (JsonNode n : arr) {
            String id = uuid(n);
            if (out.contains(id)) {
                throw new IllegalArgumentException("Un bloque no puede repetirse como elemento.");
            }
            out.add(id);
        }
        return out;
    }

    private static List<UUID> ids(JsonNode arr) {
        List<UUID> out = new ArrayList<>();
        if (arr != null && arr.isArray()) {
            for (JsonNode a : arr) {
                if (a.isTextual()) {
                    out.add(UUID.fromString(a.asText()));
                }
            }
        }
        return out;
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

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
 * Whitelist normalizer for DRAG_DROP_LINKED block content (spec 075):
 * {@code {prompt, explanation, itemIds, targets:[{id, acceptedIds}]}}. The activity owns no blocks:
 * {@code itemIds} links up to {@link #MAX_ITEMS} existing BUTTON blocks of the same page (the
 * draggable items) and {@code targets} up to {@link #MAX_TARGETS} existing TEXT_INPUT blocks (the
 * drop targets, in placement order), each with the items it accepts. Pure (no Spring); that the ids
 * are really blocks of this page, unlinked elsewhere, is checked by the service. An optional
 * {@code instant: true} (stored only when on) checks each item as soon as it is placed.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code LINKED_DRAG_DROP_*})
 * — keep them identical.
 */
public final class LinkedDragDropContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MIN_ITEMS = 2;
    public static final int MAX_ITEMS = 10;
    public static final int MAX_TARGETS = 10;
    public static final int MAX_ACCEPTED = 10;

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String INVALID = "Las piezas de la actividad no son válidas.";

    private LinkedDragDropContent() {}

    /** Returns exactly {@code {prompt, explanation, itemIds, targets}}; anything invalid is a 422 (409 when full). */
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

        List<String> items = new ArrayList<>();
        JsonNode rawItems = content.get("itemIds");
        if (rawItems != null && !rawItems.isNull()) {
            if (!rawItems.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode n : rawItems) {
                String id = uuid(n);
                if (items.contains(id)) {
                    throw new IllegalArgumentException("Un botón no puede repetirse como elemento.");
                }
                items.add(id);
            }
            if (items.size() > MAX_ITEMS) {
                throw new ActivityFullException(
                        "Una actividad no puede tener más de " + MAX_ITEMS + " elementos.");
            }
        }

        Map<String, List<String>> targets = new LinkedHashMap<>();
        JsonNode rawTargets = content.get("targets");
        if (rawTargets != null && !rawTargets.isNull()) {
            if (!rawTargets.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode t : rawTargets) {
                if (!t.isObject()) {
                    throw new IllegalArgumentException(INVALID);
                }
                String id = uuid(t.get("id"));
                if (targets.containsKey(id) || items.contains(id)) {
                    throw new IllegalArgumentException("Un cuadro de texto no puede repetirse como destino.");
                }
                List<String> accepted = new ArrayList<>();
                JsonNode rawAccepted = t.get("acceptedIds");
                if (rawAccepted != null && !rawAccepted.isNull()) {
                    if (!rawAccepted.isArray()) {
                        throw new IllegalArgumentException(INVALID);
                    }
                    for (JsonNode a : rawAccepted) {
                        String aid = uuid(a);
                        if (accepted.contains(aid)) {
                            throw new IllegalArgumentException("Un elemento aceptado no puede repetirse.");
                        }
                        if (!items.contains(aid)) {
                            throw new IllegalArgumentException(
                                    "Un elemento aceptado debe ser uno de los botones de la actividad.");
                        }
                        accepted.add(aid);
                    }
                    if (accepted.size() > MAX_ACCEPTED) {
                        throw new IllegalArgumentException(
                                "Un destino no puede aceptar más de " + MAX_ACCEPTED + " elementos.");
                    }
                }
                targets.put(id, accepted);
            }
            if (targets.size() > MAX_TARGETS) {
                throw new ActivityFullException(
                        "Una actividad no puede tener más de " + MAX_TARGETS + " destinos.");
            }
        }

        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.put("explanation", explanation);
        ArrayNode itemsOut = node.putArray("itemIds");
        items.forEach(itemsOut::add);
        ArrayNode targetsOut = node.putArray("targets");
        targets.forEach((id, accepted) -> {
            ObjectNode t = targetsOut.addObject();
            t.put("id", id);
            ArrayNode a = t.putArray("acceptedIds");
            accepted.forEach(a::add);
        });
        if (isInstant(content)) {
            node.put("instant", true);
        }
        return node;
    }

    /**
     * The stored content without the {@code removed} blocks: gone from {@code itemIds} and from every
     * {@code acceptedIds}, and a removed target loses its whole entry. Used when linked blocks are deleted.
     */
    public static JsonNode without(JsonNode stored, Set<UUID> removed) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        node.put("explanation", stored.path("explanation").asText(""));
        ArrayNode items = node.putArray("itemIds");
        itemIds(stored).stream().filter(i -> !removed.contains(i)).forEach(i -> items.add(i.toString()));
        ArrayNode targets = node.putArray("targets");
        for (UUID target : targetIds(stored)) {
            if (removed.contains(target)) {
                continue;
            }
            ObjectNode t = targets.addObject();
            t.put("id", target.toString());
            ArrayNode accepted = t.putArray("acceptedIds");
            acceptedIds(stored, target).stream().filter(a -> !removed.contains(a))
                    .forEach(a -> accepted.add(a.toString()));
        }
        if (isInstant(stored)) {
            node.put("instant", true);
        }
        return node;
    }

    /** Whether every item is checked as soon as it is placed (its clip then plays when it is right). */
    public static boolean isInstant(JsonNode stored) {
        return stored.path("instant").asBoolean(false);
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** The stored item ids, in order. */
    public static List<UUID> itemIds(JsonNode stored) {
        List<UUID> out = new ArrayList<>();
        JsonNode arr = stored == null ? null : stored.get("itemIds");
        if (arr != null && arr.isArray()) {
            for (JsonNode a : arr) {
                if (a.isTextual()) {
                    out.add(UUID.fromString(a.asText()));
                }
            }
        }
        return out;
    }

    /** The stored target ids, in placement order. */
    public static List<UUID> targetIds(JsonNode stored) {
        List<UUID> out = new ArrayList<>();
        JsonNode arr = stored == null ? null : stored.get("targets");
        if (arr != null && arr.isArray()) {
            for (JsonNode t : arr) {
                if (t.path("id").isTextual()) {
                    out.add(UUID.fromString(t.path("id").asText()));
                }
            }
        }
        return out;
    }

    /** The accepted item ids of the stored target {@code targetId} (empty when unknown). */
    public static List<UUID> acceptedIds(JsonNode stored, UUID targetId) {
        List<UUID> out = new ArrayList<>();
        JsonNode arr = stored == null ? null : stored.get("targets");
        if (arr != null && arr.isArray()) {
            for (JsonNode t : arr) {
                if (targetId.toString().equals(t.path("id").asText())) {
                    for (JsonNode a : t.path("acceptedIds")) {
                        if (a.isTextual()) {
                            out.add(UUID.fromString(a.asText()));
                        }
                    }
                }
            }
        }
        return out;
    }

    /** The linked items that still exist as BUTTON blocks of {@code pageBlocks}, in order. */
    public static List<UUID> existingItems(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return existing(itemIds(stored), "BUTTON", pageBlocks);
    }

    /** The linked targets that still exist as TEXT_INPUT blocks of {@code pageBlocks}, in order. */
    public static List<UUID> existingTargets(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return existing(targetIds(stored), "TEXT_INPUT", pageBlocks);
    }

    private static List<UUID> existing(List<UUID> ids, String type, Collection<PageBlock> pageBlocks) {
        Set<UUID> ofType = new HashSet<>();
        for (PageBlock b : pageBlocks) {
            if (type.equals(b.type())) {
                ofType.add(b.id());
            }
        }
        return ids.stream().filter(ofType::contains).toList();
    }

    /**
     * Whether visitors can play it: at least {@link #MIN_ITEMS} existing items, at least one existing
     * target, and every existing target accepting at least one existing item. Anything less stays
     * hidden from the public lesson.
     */
    public static boolean isPlayable(JsonNode stored, Collection<PageBlock> pageBlocks) {
        List<UUID> items = existingItems(stored, pageBlocks);
        List<UUID> targets = existingTargets(stored, pageBlocks);
        if (items.size() < MIN_ITEMS || targets.isEmpty()) {
            return false;
        }
        for (UUID target : targets) {
            if (acceptedIds(stored, target).stream().noneMatch(items::contains)) {
                return false;
            }
        }
        return true;
    }

    /**
     * Right when every existing target holds one of its accepted items (matched by block id, never by
     * label) and no item is used twice. {@code placements} has one entry per existing target (the
     * caller checks the length); an empty or unknown entry is simply wrong.
     */
    public static boolean matches(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> placements) {
        return !results(stored, pageBlocks, placements).contains(false);
    }

    /** Right/wrong per existing target, by the rules of {@link #matches}; of a repeated item only the first use counts. */
    public static List<Boolean> results(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> placements) {
        List<UUID> targets = existingTargets(stored, pageBlocks);
        List<UUID> items = existingItems(stored, pageBlocks);
        Set<UUID> used = new HashSet<>();
        List<Boolean> out = new ArrayList<>();
        for (int i = 0; i < targets.size(); i++) {
            String raw = placements.get(i);
            UUID placed;
            try {
                placed = raw == null ? null : UUID.fromString(raw);
            } catch (IllegalArgumentException e) {
                placed = null;
            }
            out.add(placed != null && items.contains(placed) && used.add(placed)
                    && acceptedIds(stored, targets.get(i)).contains(placed));
        }
        return out;
    }

    /** Public content, built from scratch: the instruction, the existing target ids in order and {@code instant} when on. */
    public static JsonNode publicView(JsonNode stored, Collection<PageBlock> pageBlocks) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        ArrayNode ids = node.putArray("targetIds");
        existingTargets(stored, pageBlocks).forEach(t -> ids.add(t.toString()));
        if (isInstant(stored)) {
            node.put("instant", true);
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

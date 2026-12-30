package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.UUID;

/**
 * Whitelist normalizer and checker for SORT block content (spec 086): {@code {prompt, explanation, itemIds}}.
 * The activity owns no blocks: {@code itemIds} links up to {@link #MAX_ITEMS} existing BUTTON, TEXT or IMAGE
 * blocks of the same page, listed in their <b>correct order</b>. The blocks stay where the teacher placed
 * them: the places they occupy, read in page order ({@link #slotOrder}), are the positions, and the correct
 * arrangement puts the k-th listed item in position k. Items showing the same content
 * ({@link #itemKey}) are interchangeable. Pure (no Spring); that the ids are really such blocks of this page,
 * unlinked elsewhere, is checked by the service.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code SORT_*}) and the keys in
 * {@code front-end/src/lib/sortActivity.ts} — keep them identical.
 */
public final class SortContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MIN_ITEMS = 2;
    public static final int MAX_ITEMS = 10;

    /** The block types that can be items. */
    public static final Set<String> ITEM_TYPES = Set.of("BUTTON", "TEXT", "IMAGE");

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String INVALID = "Los elementos de la actividad no son válidos.";

    private SortContent() {}

    /** Returns exactly {@code {prompt, explanation, itemIds}}; invalid is a 422 (409 when full). */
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
        JsonNode raw = content.get("itemIds");
        if (raw != null && !raw.isNull()) {
            if (!raw.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode n : raw) {
                String id = uuid(n);
                if (items.contains(id)) {
                    throw new IllegalArgumentException("Un bloque no puede repetirse como elemento.");
                }
                items.add(id);
            }
        }
        if (items.size() > MAX_ITEMS) {
            throw new ActivityFullException(
                    "Una actividad de ordenar no puede tener más de " + MAX_ITEMS + " elementos.");
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.put("explanation", explanation);
        ArrayNode arr = node.putArray("itemIds");
        items.forEach(arr::add);
        copyArrows(content, node);
        return node;
    }

    /** The stored content without the {@code removed} blocks. */
    public static JsonNode without(JsonNode stored, Set<UUID> removed) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        node.put("explanation", stored.path("explanation").asText(""));
        ArrayNode arr = node.putArray("itemIds");
        itemIds(stored).stream().filter(i -> !removed.contains(i)).forEach(i -> arr.add(i.toString()));
        copyArrows(stored, node);
        return node;
    }

    /** Whether the items also show arrows that move them one position; stored and sent only when true. */
    private static void copyArrows(JsonNode from, ObjectNode to) {
        if (from.path("arrows").asBoolean(false)) {
            to.put("arrows", true);
        }
    }

    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** The linked ids in correct order, existing or not. */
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

    /** The linked items that still exist as BUTTON/TEXT/IMAGE blocks of {@code pageBlocks}, in correct order. */
    public static List<UUID> existingItems(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> ofType = new HashSet<>();
        for (PageBlock b : pageBlocks) {
            if (ITEM_TYPES.contains(b.type())) {
                ofType.add(b.id());
            }
        }
        return itemIds(stored).stream().filter(ofType::contains).toList();
    }

    /**
     * The existing items in <b>page reading order</b> — the order of the positions: top-level blocks by
     * {@code displayOrder}, each GROUP's children (by {@code displayOrder}) at the group's place.
     */
    public static List<UUID> slotOrder(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> mine = new HashSet<>(existingItems(stored, pageBlocks));
        List<UUID> out = new ArrayList<>();
        for (PageBlock b : readingOrder(pageBlocks)) {
            if (mine.contains(b.id())) {
                out.add(b.id());
            }
        }
        return out;
    }

    /**
     * What a learner sees in an item: {@code BUTTON:label}, {@code TEXT:plain text} (formatting ignored) or
     * {@code IMAGE:imageId|alt}, plus its audio clip when it has one (spec 097). Two items with the same key are
     * interchangeable.
     */
    public static String itemKey(PageBlock b) {
        String key = switch (b.type()) {
            case "BUTTON" -> "BUTTON:" + b.content().path("label").asText("");
            case "TEXT" -> "TEXT:" + RichTextDocument.plainText(b.content());
            case "IMAGE" -> "IMAGE:" + b.imageId() + "|" + b.content().path("alt").asText("");
            default -> b.type() + ":" + b.id();
        };
        // Spec 097: items that look the same but sound different are different items.
        return b.audioId() == null ? key : key + "|audio:" + b.audioId();
    }

    /** Playable: at least {@link #MIN_ITEMS} existing items, and not all of them interchangeable. */
    public static boolean isPlayable(JsonNode stored, Collection<PageBlock> pageBlocks) {
        List<UUID> items = existingItems(stored, pageBlocks);
        if (items.size() < MIN_ITEMS) {
            return false;
        }
        Map<UUID, PageBlock> byId = byId(pageBlocks);
        Set<String> keys = new HashSet<>();
        for (UUID id : items) {
            keys.add(itemKey(byId.get(id)));
        }
        return keys.size() >= 2;
    }

    /**
     * Which item to show in each position (position order): a random permutation of the existing items that
     * is never the correct arrangement — compared by key, so swapping two identical words does not count as
     * shuffled. When the draw happens to be correct it is rotated by one, which differs unless every item is
     * interchangeable (then the activity is not playable).
     */
    public static List<UUID> shuffle(JsonNode stored, Collection<PageBlock> pageBlocks, Random random) {
        List<UUID> correct = existingItems(stored, pageBlocks);
        List<UUID> shown = new ArrayList<>(correct);
        Collections.shuffle(shown, random);
        if (shown.size() > 1 && sameKeys(shown, correct, byId(pageBlocks))) {
            Collections.rotate(shown, 1);
        }
        return shown;
    }

    /**
     * Right/wrong per position. {@code order} is the item shown in each position, in position order; it must
     * be a permutation of the existing items (else 422). A position is right when it shows the item that
     * belongs there or one interchangeable with it.
     */
    public static boolean[] check(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> order) {
        List<UUID> correct = existingItems(stored, pageBlocks);
        if (order == null || order.size() != correct.size()) {
            throw new IllegalArgumentException("Ordena todos los elementos de la actividad.");
        }
        List<UUID> given = new ArrayList<>();
        for (String raw : order) {
            UUID id;
            try {
                id = raw == null ? null : UUID.fromString(raw.trim());
            } catch (IllegalArgumentException e) {
                id = null;
            }
            if (id == null || !correct.contains(id) || given.contains(id)) {
                throw new IllegalArgumentException("Ordena todos los elementos de la actividad.");
            }
            given.add(id);
        }
        Map<UUID, PageBlock> byId = byId(pageBlocks);
        boolean[] out = new boolean[correct.size()];
        for (int i = 0; i < out.length; i++) {
            out[i] = itemKey(byId.get(given.get(i))).equals(itemKey(byId.get(correct.get(i))));
        }
        return out;
    }

    /** The existing items in correct order (for the reveal). */
    public static List<String> revealOrder(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return existingItems(stored, pageBlocks).stream().map(UUID::toString).toList();
    }

    /** Public content, built from scratch: the instruction and the items as first shown, in position order. */
    public static JsonNode publicView(JsonNode stored, List<UUID> slotIds) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        ArrayNode arr = node.putArray("slotIds");
        slotIds.forEach(i -> arr.add(i.toString()));
        copyArrows(stored, node);
        return node;
    }

    /** Top-level blocks by display order, with each group's children (by display order) at its place. */
    static List<PageBlock> readingOrder(Collection<PageBlock> pageBlocks) {
        Map<UUID, List<PageBlock>> children = new HashMap<>();
        List<PageBlock> top = new ArrayList<>();
        for (PageBlock b : pageBlocks) {
            if (b.parentBlockId() == null) {
                top.add(b);
            } else {
                children.computeIfAbsent(b.parentBlockId(), k -> new ArrayList<>()).add(b);
            }
        }
        top.sort(Comparator.comparingInt(PageBlock::displayOrder));
        List<PageBlock> out = new ArrayList<>();
        for (PageBlock b : top) {
            out.add(b);
            List<PageBlock> kids = children.getOrDefault(b.id(), List.of());
            kids.stream().sorted(Comparator.comparingInt(PageBlock::displayOrder)).forEach(out::add);
        }
        return out;
    }

    private static boolean sameKeys(List<UUID> a, List<UUID> b, Map<UUID, PageBlock> byId) {
        for (int i = 0; i < a.size(); i++) {
            if (!itemKey(byId.get(a.get(i))).equals(itemKey(byId.get(b.get(i))))) {
                return false;
            }
        }
        return true;
    }

    private static Map<UUID, PageBlock> byId(Collection<PageBlock> pageBlocks) {
        Map<UUID, PageBlock> map = new HashMap<>();
        for (PageBlock b : pageBlocks) {
            map.put(b.id(), b);
        }
        return map;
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

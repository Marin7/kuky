package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.Collection;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Whitelist normalizer and checker for CLASSIFY block content (spec 087):
 * {@code {prompt, explanation, categoryIds, items:[{id, categoryId}]}}. The activity owns no blocks:
 * {@code categoryIds} links up to {@link #MAX_CATEGORIES} existing GROUP blocks of the same page (the
 * categories, in display order) and {@code items} up to {@link #MAX_ITEMS} existing BUTTON, TEXT or IMAGE
 * blocks, each with the category it belongs to ({@code null} while the teacher is still authoring). A
 * {@code categoryId} that is not one of {@code categoryIds} is stored as {@code null}, so unlinking a category
 * leaves its items linked but unassigned. Pure (no Spring); that the ids are really such blocks of this page,
 * unlinked elsewhere, is checked by the service.
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code CLASSIFY_*}) and the
 * {@link Problem}s in {@code front-end/src/lib/classifyActivity.ts} — keep them identical.
 */
public final class ClassifyContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MIN_CATEGORIES = 2;
    public static final int MAX_CATEGORIES = 6;
    public static final int MIN_ITEMS = 2;
    public static final int MAX_ITEMS = 10;

    /** The block types that can be items (categories are GROUPs). */
    public static final Set<String> ITEM_TYPES = SortContent.ITEM_TYPES;

    /** Why an activity is not playable yet. */
    public enum Problem {
        FEW_CATEGORIES, FEW_ITEMS, UNASSIGNED_ITEM, EMPTY_CATEGORY, ITEM_IN_CATEGORY, IDENTICAL_ACROSS_CATEGORIES
    }

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final String INVALID = "Los elementos de la actividad no son válidos.";
    private static final String CHECK_ALL = "Clasifica todos los elementos de la actividad.";

    private ClassifyContent() {}

    /** Returns exactly {@code {prompt, explanation, categoryIds, items}}; invalid is a 422 (409 when full). */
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
        Set<String> seen = new HashSet<>();
        List<String> categories = new ArrayList<>();
        JsonNode rawCategories = content.get("categoryIds");
        if (rawCategories != null && !rawCategories.isNull()) {
            if (!rawCategories.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode n : rawCategories) {
                String id = uuid(n);
                if (!seen.add(id)) {
                    throw new IllegalArgumentException("Un bloque no puede repetirse en la actividad.");
                }
                categories.add(id);
            }
        }
        if (categories.size() > MAX_CATEGORIES) {
            throw new ActivityFullException(
                    "Una actividad de clasificar no puede tener más de " + MAX_CATEGORIES + " categorías.");
        }
        Map<String, String> items = new LinkedHashMap<>();
        JsonNode rawItems = content.get("items");
        if (rawItems != null && !rawItems.isNull()) {
            if (!rawItems.isArray()) {
                throw new IllegalArgumentException(INVALID);
            }
            for (JsonNode n : rawItems) {
                if (n == null || !n.isObject()) {
                    throw new IllegalArgumentException(INVALID);
                }
                String id = uuid(n.get("id"));
                if (!seen.add(id)) {
                    throw new IllegalArgumentException("Un bloque no puede repetirse en la actividad.");
                }
                JsonNode rawCategory = n.get("categoryId");
                String category = rawCategory == null || rawCategory.isNull() ? null : uuid(rawCategory);
                // A category no longer linked leaves its items linked but unassigned (FR-004).
                items.put(id, category != null && categories.contains(category) ? category : null);
            }
        }
        if (items.size() > MAX_ITEMS) {
            throw new ActivityFullException(
                    "Una actividad de clasificar no puede tener más de " + MAX_ITEMS + " elementos.");
        }
        return build(prompt, explanation, categories, items);
    }

    /**
     * The stored content without the {@code removed} blocks: removed categories leave the list (their items
     * stay linked, unassigned) and removed items leave the activity.
     */
    public static JsonNode without(JsonNode stored, Set<UUID> removed) {
        List<String> categories = new ArrayList<>();
        for (UUID c : categoryIds(stored)) {
            if (!removed.contains(c)) {
                categories.add(c.toString());
            }
        }
        Map<String, String> items = new LinkedHashMap<>();
        for (Map.Entry<UUID, UUID> e : assignments(stored).entrySet()) {
            if (removed.contains(e.getKey())) {
                continue;
            }
            UUID category = e.getValue();
            items.put(e.getKey().toString(),
                    category == null || removed.contains(category) ? null : category.toString());
        }
        return build(stored.path("prompt").asText(""), stored.path("explanation").asText(""), categories, items);
    }

    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /** The linked categories in display order, existing or not. */
    public static List<UUID> categoryIds(JsonNode stored) {
        List<UUID> out = new ArrayList<>();
        JsonNode arr = stored == null ? null : stored.get("categoryIds");
        if (arr != null && arr.isArray()) {
            for (JsonNode a : arr) {
                if (a.isTextual()) {
                    out.add(UUID.fromString(a.asText()));
                }
            }
        }
        return out;
    }

    /** The linked items in the teacher's order, existing or not. */
    public static List<UUID> itemIds(JsonNode stored) {
        return new ArrayList<>(assignments(stored).keySet());
    }

    /** The category an item belongs to, or null (unassigned or not an item). */
    public static UUID categoryOf(JsonNode stored, UUID itemId) {
        return assignments(stored).get(itemId);
    }

    /** The linked categories that still exist as GROUP blocks of {@code pageBlocks}, in display order. */
    public static List<UUID> existingCategories(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> groups = new HashSet<>();
        for (PageBlock b : pageBlocks) {
            if ("GROUP".equals(b.type())) {
                groups.add(b.id());
            }
        }
        return categoryIds(stored).stream().filter(groups::contains).toList();
    }

    /** The linked items that still exist as BUTTON/TEXT/IMAGE blocks of {@code pageBlocks}, teacher order. */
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
     * The existing items in <b>page reading order</b> (top-level blocks by display order, a group's children at
     * the group's place) — the order the public view, the check and the reveal use, so the teacher's list
     * order never hints at the categories.
     */
    public static List<UUID> itemOrder(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<UUID> mine = new HashSet<>(existingItems(stored, pageBlocks));
        List<UUID> out = new ArrayList<>();
        for (PageBlock b : SortContent.readingOrder(pageBlocks)) {
            if (mine.contains(b.id())) {
                out.add(b.id());
            }
        }
        return out;
    }

    /** Everything that keeps the activity from being playable; empty when it is playable. */
    public static Set<Problem> problems(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Set<Problem> out = EnumSet.noneOf(Problem.class);
        List<UUID> categories = existingCategories(stored, pageBlocks);
        List<UUID> items = existingItems(stored, pageBlocks);
        if (categories.size() < MIN_CATEGORIES) {
            out.add(Problem.FEW_CATEGORIES);
        }
        if (items.size() < MIN_ITEMS) {
            out.add(Problem.FEW_ITEMS);
        }
        Map<UUID, UUID> assigned = assignments(stored);
        Map<UUID, PageBlock> byId = byId(pageBlocks);
        Set<UUID> used = new HashSet<>();
        Map<String, UUID> categoryOfKey = new HashMap<>();
        for (UUID item : items) {
            UUID category = assigned.get(item);
            if (category == null || !categories.contains(category)) {
                out.add(Problem.UNASSIGNED_ITEM);
            } else {
                used.add(category);
                UUID other = categoryOfKey.putIfAbsent(SortContent.itemKey(byId.get(item)), category);
                if (other != null && !other.equals(category)) {
                    out.add(Problem.IDENTICAL_ACROSS_CATEGORIES);
                }
            }
            UUID parent = byId.get(item).parentBlockId();
            if (parent != null && categories.contains(parent)) {
                out.add(Problem.ITEM_IN_CATEGORY);
            }
        }
        if (!used.containsAll(categories)) {
            out.add(Problem.EMPTY_CATEGORY);
        }
        return out;
    }

    public static boolean isPlayable(JsonNode stored, Collection<PageBlock> pageBlocks) {
        return problems(stored, pageBlocks).isEmpty();
    }

    /**
     * Right/wrong per item, in {@link #itemOrder}. {@code assignments} is the category the learner put each
     * item in, same order; it must have one existing category per existing item (else 422).
     */
    public static boolean[] check(JsonNode stored, Collection<PageBlock> pageBlocks, List<String> assignments) {
        List<UUID> items = itemOrder(stored, pageBlocks);
        List<UUID> categories = existingCategories(stored, pageBlocks);
        if (assignments == null || assignments.size() != items.size()) {
            throw new IllegalArgumentException(CHECK_ALL);
        }
        Map<UUID, UUID> correct = assignments(stored);
        boolean[] out = new boolean[items.size()];
        for (int i = 0; i < out.length; i++) {
            UUID given = parse(assignments.get(i));
            if (given == null || !categories.contains(given)) {
                throw new IllegalArgumentException(CHECK_ALL);
            }
            out[i] = given.equals(correct.get(items.get(i)));
        }
        return out;
    }

    /** The correct category of each item, in {@link #itemOrder} (for the reveal). */
    public static List<String> revealAssignments(JsonNode stored, Collection<PageBlock> pageBlocks) {
        Map<UUID, UUID> correct = assignments(stored);
        return itemOrder(stored, pageBlocks).stream().map(i -> String.valueOf(correct.get(i))).toList();
    }

    /** Public content, built from scratch: the instruction, the categories and the items in reading order. */
    public static JsonNode publicView(JsonNode stored, Collection<PageBlock> pageBlocks) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        ArrayNode cats = node.putArray("categoryIds");
        existingCategories(stored, pageBlocks).forEach(c -> cats.add(c.toString()));
        ArrayNode items = node.putArray("itemIds");
        itemOrder(stored, pageBlocks).forEach(i -> items.add(i.toString()));
        return node;
    }

    /** Item id → category id (null when unassigned), in the teacher's order. */
    private static Map<UUID, UUID> assignments(JsonNode stored) {
        Map<UUID, UUID> out = new LinkedHashMap<>();
        JsonNode arr = stored == null ? null : stored.get("items");
        if (arr != null && arr.isArray()) {
            for (JsonNode n : arr) {
                JsonNode id = n.get("id");
                if (id != null && id.isTextual()) {
                    JsonNode c = n.get("categoryId");
                    out.put(UUID.fromString(id.asText()),
                            c != null && c.isTextual() ? UUID.fromString(c.asText()) : null);
                }
            }
        }
        return out;
    }

    private static JsonNode build(String prompt, String explanation, List<String> categories,
                                  Map<String, String> items) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.put("explanation", explanation);
        ArrayNode cats = node.putArray("categoryIds");
        categories.forEach(cats::add);
        ArrayNode arr = node.putArray("items");
        items.forEach((id, category) -> {
            ObjectNode item = arr.addObject();
            item.put("id", id);
            if (category == null) {
                item.putNull("categoryId");
            } else {
                item.put("categoryId", category);
            }
        });
        return node;
    }

    private static UUID parse(String raw) {
        try {
            return raw == null ? null : UUID.fromString(raw.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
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

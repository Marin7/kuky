package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.ClassifyContent;
import com.kuky.backend.lessons.service.ClassifyContent.Problem;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ClassifyContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID PAGE = UUID.randomUUID();
    private static final UUID MASC = UUID.randomUUID();
    private static final UUID FEM = UUID.randomUUID();
    private static final UUID POOL = UUID.randomUUID();
    private static final UUID A = UUID.randomUUID();
    private static final UUID B = UUID.randomUUID();
    private static final UUID C = UUID.randomUUID();
    private static final UUID D = UUID.randomUUID();

    private static PageBlock button(UUID id, String label, int order, UUID parent) {
        ObjectNode c = M.createObjectNode();
        c.put("label", label);
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "BUTTON", c, order, now, now, null, null, order, parent);
    }

    private static PageBlock group(UUID id, int order) {
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "GROUP", M.createObjectNode(), order, now, now, null, null, order, null);
    }

    private static PageBlock textInput(UUID id, int order) {
        Instant now = Instant.now();
        return new PageBlock(id, PAGE, "TEXT_INPUT", M.createObjectNode(), order, now, now, null, null, order, null);
    }

    /** Items in pairs (itemId, categoryId-or-null). */
    private static JsonNode content(List<UUID> categories, Object... pairs) {
        ObjectNode n = M.createObjectNode();
        n.put("prompt", "Clasifica");
        n.put("explanation", "Bien.");
        var cats = n.putArray("categoryIds");
        categories.forEach(c -> cats.add(c.toString()));
        var items = n.putArray("items");
        for (int i = 0; i < pairs.length; i += 2) {
            ObjectNode item = items.addObject();
            item.put("id", pairs[i].toString());
            if (pairs[i + 1] == null) {
                item.putNull("categoryId");
            } else {
                item.put("categoryId", pairs[i + 1].toString());
            }
        }
        return n;
    }

    /** Groups MASC (0) and FEM (1), then buttons a b c d at the top level (2..5). */
    private static List<PageBlock> page() {
        return List.of(group(MASC, 0), group(FEM, 1),
                button(A, "libro", 2, null), button(B, "mesa", 3, null),
                button(C, "perro", 4, null), button(D, "casa", 5, null));
    }

    private static JsonNode valid() {
        return ClassifyContent.normalize(content(List.of(MASC, FEM), A, MASC, B, FEM, C, MASC, D, FEM));
    }

    // --- normalize ---

    @Test
    void normalizeKeepsWhitelistShape() {
        ObjectNode raw = (ObjectNode) content(List.of(MASC, FEM), A, MASC, B, null);
        raw.put("extra", "x");
        ((ObjectNode) raw.get("items").get(0)).put("junk", 1);
        JsonNode n = ClassifyContent.normalize(raw);
        assertEquals(Set.of("prompt", "explanation", "categoryIds", "items"), fieldNames(n));
        assertEquals(Set.of("id", "categoryId"), fieldNames(n.get("items").get(0)));
        assertEquals(MASC, ClassifyContent.categoryOf(n, A));
        assertNull(ClassifyContent.categoryOf(n, B));
    }

    @Test
    void emptyDraftIsValid() {
        JsonNode n = ClassifyContent.normalize(M.createObjectNode());
        assertEquals(0, n.get("categoryIds").size());
        assertEquals(0, n.get("items").size());
        assertEquals("", n.get("prompt").asText());
    }

    @Test
    void categoryOutsideTheListBecomesNull() {
        JsonNode n = ClassifyContent.normalize(content(List.of(MASC), A, FEM));
        assertNull(ClassifyContent.categoryOf(n, A));
        assertEquals(List.of(A), ClassifyContent.itemIds(n));
    }

    @Test
    void rejectsBadInput() {
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.normalize(M.createArrayNode()));
        ObjectNode badId = (ObjectNode) content(List.of(MASC));
        badId.putArray("categoryIds").add("not-a-uuid");
        assertThrows(IllegalArgumentException.class, () -> ClassifyContent.normalize(badId));
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.normalize(content(List.of(MASC, MASC))));
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.normalize(content(List.of(MASC), A, MASC, A, MASC)));
        // the same block as category and item
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.normalize(content(List.of(MASC), MASC, null)));
        ObjectNode badExplanation = (ObjectNode) content(List.of());
        badExplanation.put("explanation", 5);
        assertThrows(IllegalArgumentException.class, () -> ClassifyContent.normalize(badExplanation));
        ObjectNode longPrompt = (ObjectNode) content(List.of());
        longPrompt.put("prompt", "x".repeat(301));
        assertThrows(IllegalArgumentException.class, () -> ClassifyContent.normalize(longPrompt));
        ObjectNode longExplanation = (ObjectNode) content(List.of());
        longExplanation.put("explanation", "x".repeat(301));
        assertThrows(IllegalArgumentException.class, () -> ClassifyContent.normalize(longExplanation));
    }

    @Test
    void limitsAreActivityFull() {
        List<UUID> seven = new ArrayList<>();
        for (int i = 0; i < 7; i++) {
            seven.add(UUID.randomUUID());
        }
        assertThrows(ActivityFullException.class, () -> ClassifyContent.normalize(content(seven)));
        Object[] eleven = new Object[22];
        for (int i = 0; i < 11; i++) {
            eleven[2 * i] = UUID.randomUUID();
            eleven[2 * i + 1] = null;
        }
        assertThrows(ActivityFullException.class, () -> ClassifyContent.normalize(content(List.of(), eleven)));
    }

    // --- without ---

    @Test
    void withoutRemovesItemsAndUnassignsRemovedCategories() {
        JsonNode n = ClassifyContent.without(valid(), Set.of(A, MASC));
        assertEquals(List.of(FEM), ClassifyContent.categoryIds(n));
        assertEquals(List.of(B, C, D), ClassifyContent.itemIds(n));
        assertNull(ClassifyContent.categoryOf(n, C));
        assertEquals(FEM, ClassifyContent.categoryOf(n, B));
        assertEquals("Clasifica", n.get("prompt").asText());
    }

    // --- existing / order ---

    @Test
    void existingIgnoresMissingAndWrongTypes() {
        UUID input = UUID.randomUUID();
        UUID otherInput = UUID.randomUUID();
        JsonNode n = ClassifyContent.normalize(content(List.of(MASC, input), A, MASC, otherInput, null));
        List<PageBlock> blocks = List.of(group(MASC, 0), textInput(input, 1), button(A, "a", 2, null),
                textInput(otherInput, 3));
        assertEquals(List.of(MASC), ClassifyContent.existingCategories(n, blocks));
        assertEquals(List.of(A), ClassifyContent.existingItems(n, blocks));
    }

    @Test
    void itemOrderFollowsReadingOrderNotListOrder() {
        // POOL group at 0 holds C (child 0) and A (child 1); B is top-level at 1; categories after.
        List<PageBlock> blocks = List.of(group(POOL, 0), button(B, "b", 1, null),
                group(MASC, 2), group(FEM, 3), button(C, "c", 0, POOL), button(A, "a", 1, POOL));
        JsonNode n = ClassifyContent.normalize(content(List.of(MASC, FEM), A, MASC, B, FEM, C, FEM));
        assertEquals(List.of(C, A, B), ClassifyContent.itemOrder(n, blocks));
    }

    // --- problems ---

    @Test
    void validActivityHasNoProblems() {
        assertTrue(ClassifyContent.problems(valid(), page()).isEmpty());
        assertTrue(ClassifyContent.isPlayable(valid(), page()));
    }

    @Test
    void eachProblemOnItsOwn() {
        assertEquals(EnumSet.of(Problem.FEW_CATEGORIES), ClassifyContent.problems(ClassifyContent.normalize(
                content(List.of(MASC), A, MASC, B, MASC)), page()));
        assertEquals(EnumSet.of(Problem.FEW_ITEMS), ClassifyContent.problems(ClassifyContent.normalize(
                content(List.of(MASC, FEM), A, MASC, D, FEM)), List.of(group(MASC, 0), group(FEM, 1),
                button(A, "libro", 2, null))).stream().filter(p -> p == Problem.FEW_ITEMS)
                .collect(java.util.stream.Collectors.toCollection(() -> EnumSet.noneOf(Problem.class))));
        assertEquals(EnumSet.of(Problem.UNASSIGNED_ITEM), ClassifyContent.problems(ClassifyContent.normalize(
                content(List.of(MASC, FEM), A, MASC, B, FEM, C, null)), page()));
        assertEquals(EnumSet.of(Problem.EMPTY_CATEGORY), ClassifyContent.problems(ClassifyContent.normalize(
                content(List.of(MASC, FEM), A, MASC, B, MASC)), page()));
        assertFalse(ClassifyContent.isPlayable(ClassifyContent.normalize(
                content(List.of(MASC, FEM), A, MASC, B, FEM, C, null)), page()));
    }

    @Test
    void itemInsideOwnCategoryIsAProblem() {
        List<PageBlock> blocks = new ArrayList<>(page());
        blocks.removeIf(b -> b.id().equals(A));
        blocks.add(button(A, "libro", 0, MASC));
        assertEquals(Set.of(Problem.ITEM_IN_CATEGORY), ClassifyContent.problems(valid(), blocks));
        // inside a group that is not a category: fine
        blocks.removeIf(b -> b.id().equals(A));
        blocks.add(group(POOL, 6));
        blocks.add(button(A, "libro", 0, POOL));
        assertTrue(ClassifyContent.problems(valid(), blocks).isEmpty());
    }

    @Test
    void identicalItemsOnlyMatterAcrossCategories() {
        List<PageBlock> blocks = List.of(group(MASC, 0), group(FEM, 1),
                button(A, "la", 2, null), button(B, "la", 3, null),
                button(C, "el", 4, null), button(D, "mesa", 5, null));
        JsonNode same = ClassifyContent.normalize(content(List.of(MASC, FEM), A, FEM, B, FEM, C, MASC, D, FEM));
        assertTrue(ClassifyContent.problems(same, blocks).isEmpty());
        JsonNode across = ClassifyContent.normalize(content(List.of(MASC, FEM), A, MASC, B, FEM, C, MASC, D, FEM));
        assertEquals(Set.of(Problem.IDENTICAL_ACROSS_CATEGORIES), ClassifyContent.problems(across, blocks));
    }

    // --- check / reveal / public view ---

    @Test
    void checkPerItemInReadingOrder() {
        // reading order: A B C D
        boolean[] right = ClassifyContent.check(valid(), page(),
                strings(MASC, FEM, MASC, FEM));
        assertArrayEquals(new boolean[]{true, true, true, true}, right);
        boolean[] some = ClassifyContent.check(valid(), page(), strings(FEM, FEM, MASC, MASC));
        assertArrayEquals(new boolean[]{false, true, true, false}, some);
    }

    @Test
    void checkRejectsIncompleteOrUnknown() {
        assertThrows(IllegalArgumentException.class, () -> ClassifyContent.check(valid(), page(), null));
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.check(valid(), page(), strings(MASC, FEM, MASC)));
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.check(valid(), page(), Arrays.asList(MASC.toString(), null,
                        MASC.toString(), FEM.toString())));
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.check(valid(), page(), strings(MASC, FEM, MASC, POOL)));
        assertThrows(IllegalArgumentException.class,
                () -> ClassifyContent.check(valid(), page(), List.of("x", "y", "z", "w")));
    }

    @Test
    void revealGivesCorrectCategoriesInReadingOrder() {
        assertEquals(strings(MASC, FEM, MASC, FEM), ClassifyContent.revealAssignments(valid(), page()));
    }

    @Test
    void publicViewHidesAssignmentsAndExplanation() {
        JsonNode view = ClassifyContent.publicView(valid(), page());
        assertEquals(Set.of("prompt", "categoryIds", "itemIds"), fieldNames(view));
        assertEquals(strings(MASC, FEM), M.convertValue(view.get("categoryIds"), List.class));
        assertEquals(strings(A, B, C, D), M.convertValue(view.get("itemIds"), List.class));
        assertFalse(view.toString().contains("Bien."));
    }

    private static List<String> strings(UUID... ids) {
        return Arrays.stream(ids).map(UUID::toString).toList();
    }

    private static Set<String> fieldNames(JsonNode n) {
        Set<String> out = new java.util.HashSet<>();
        n.fieldNames().forEachRemaining(out::add);
        return out;
    }

    private static PageBlock withClip(PageBlock b, UUID clip) {
        return new PageBlock(b.id(), b.lessonPageId(), b.type(), b.content(), b.displayOrder(), b.createdAt(),
                b.updatedAt(), b.imageId(), b.imageVersion(), b.rowIndex(), b.parentBlockId(),
                null, null, null, null, clip, 1);
    }

    /** Spec 097: same look, different clip: they may belong to different categories. */
    @Test
    void itemsWithDifferentClipsAreNotIdentical() {
        UUID clip = UUID.randomUUID();
        JsonNode c = content(List.of(MASC, FEM), A, MASC, B, FEM);
        PageBlock a = button(A, "Escucha", 2, null);
        PageBlock b = button(B, "Escucha", 3, null);
        assertFalse(ClassifyContent.isPlayable(c, List.of(group(MASC, 0), group(FEM, 1), withClip(a, clip), withClip(b, clip))));
        assertTrue(ClassifyContent.isPlayable(c,
                List.of(group(MASC, 0), group(FEM, 1), withClip(a, clip), withClip(b, UUID.randomUUID()))));
    }
}

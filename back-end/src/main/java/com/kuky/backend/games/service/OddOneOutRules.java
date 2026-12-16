package com.kuky.backend.games.service;

import com.kuky.backend.games.model.OddOneOutGroup;
import com.kuky.backend.games.model.OddOneOutItem;
import com.kuky.backend.games.model.OddOneOutSet;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * The rules of the game "El intruso" (spec 095), pure: no Spring, no I/O. The teacher's sets are
 * normalized and validated here, and each pick is judged here.
 *
 * <p>The limits, the forbidden characters and {@link #duplicateKey} are mirrored in
 * {@code front-end/src/lib/oddOneOut.ts} for the teacher's live checks — keep them identical.
 */
public final class OddOneOutRules {

    public static final int MIN_GROUPS = 5;
    public static final int MAX_GROUPS = 30;
    public static final int ITEMS_PER_GROUP = 4;
    public static final int TOPIC_MAX = 60;
    public static final int ITEM_MAX = 40;
    public static final int EXPLANATION_MAX = 200;
    /** Reserved by the teacher's paste format. */
    public static final String FORBIDDEN_ITEM_CHARS = ",*|";

    private OddOneOutRules() {
    }

    /** One item as sent by the teacher. */
    public record ItemInput(String id, String text) {
    }

    /** One group as sent by the teacher. */
    public record GroupInput(String id, List<ItemInput> items, Integer intruderIndex, String explanation) {
    }

    /** The outcome of one pick. The intruder and the explanation are returned either way. */
    public record Judgement(boolean correct, UUID intruderId, String explanation) {
    }

    public static String normalizeTopic(String raw) {
        return GameText.normalizePlainText(raw, TOPIC_MAX, false, "El tema");
    }

    /**
     * Normalizes a set's groups, keeping their order. Group and item ids are kept when valid and
     * not used elsewhere in the set, otherwise assigned.
     *
     * @throws IllegalArgumentException with a Spanish message (→ 422 VALIDATION_ERROR)
     */
    public static List<OddOneOutGroup> normalizeGroups(List<GroupInput> rows) {
        if (rows == null) {
            throw new IllegalArgumentException("Faltan los grupos.");
        }
        if (rows.size() < MIN_GROUPS || rows.size() > MAX_GROUPS) {
            throw new IllegalArgumentException("Una lista necesita entre " + MIN_GROUPS + " y " + MAX_GROUPS
                    + " grupos (tiene " + rows.size() + ").");
        }
        List<OddOneOutGroup> out = new ArrayList<>(rows.size());
        Set<UUID> ids = new HashSet<>();
        for (int g = 0; g < rows.size(); g++) {
            out.add(normalizeGroup(g + 1, rows.get(g), ids));
        }
        return out;
    }

    private static OddOneOutGroup normalizeGroup(int n, GroupInput row, Set<UUID> ids) {
        String where = "Grupo " + n;
        if (row == null) {
            throw new IllegalArgumentException(where + ": falta el grupo.");
        }
        if (row.items() == null || row.items().size() != ITEMS_PER_GROUP) {
            throw new IllegalArgumentException(
                    where + ": necesita exactamente " + ITEMS_PER_GROUP + " elementos.");
        }
        List<String> texts = new ArrayList<>(ITEMS_PER_GROUP);
        for (int i = 0; i < ITEMS_PER_GROUP; i++) {
            ItemInput item = row.items().get(i);
            try {
                String text = GameText.normalizePlainText(item == null ? null : item.text(), ITEM_MAX, true,
                        "El elemento");
                if (text.chars().anyMatch(c -> FORBIDDEN_ITEM_CHARS.indexOf(c) >= 0)) {
                    throw new IllegalArgumentException(
                            "No puede contener comas, asteriscos ni barras verticales.");
                }
                texts.add(text);
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException(where + ", elemento " + (i + 1) + ": " + e.getMessage());
            }
        }
        Integer intruder = row.intruderIndex();
        if (intruder == null || intruder < 0 || intruder >= ITEMS_PER_GROUP) {
            throw new IllegalArgumentException(where + ": marca cuál es el intruso.");
        }
        Map<String, Integer> seen = new HashMap<>();
        for (int i = 0; i < ITEMS_PER_GROUP; i++) {
            Integer first = seen.putIfAbsent(duplicateKey(texts.get(i)), i + 1);
            if (first != null) {
                throw new IllegalArgumentException(
                        where + ": los elementos " + first + " y " + (i + 1) + " están repetidos.");
            }
        }
        String explanation;
        try {
            explanation = GameText.normalizePlainText(row.explanation(), EXPLANATION_MAX, false,
                    "La explicación");
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException(where + ": " + e.getMessage());
        }
        UUID groupId = keepOrAssign(row.id(), ids);
        List<OddOneOutItem> items = new ArrayList<>(ITEMS_PER_GROUP);
        for (int i = 0; i < ITEMS_PER_GROUP; i++) {
            items.add(new OddOneOutItem(keepOrAssign(row.items().get(i).id(), ids), texts.get(i)));
        }
        return new OddOneOutGroup(groupId, items, items.get(intruder).id(), explanation);
    }

    /** Two items of a group may not share this key: case, accents and extra spaces ignored, Ñ ≠ N. */
    public static String duplicateKey(String text) {
        return GameText.fold(GameText.collapse(text == null ? "" : text).toUpperCase(Locale.ROOT));
    }

    /**
     * Judges picking the item {@code itemId} of the group {@code groupId}.
     *
     * @throws IllegalArgumentException for an unknown group, or an item not of that group (→ 422)
     */
    public static Judgement judge(OddOneOutSet set, String groupId, String itemId) {
        UUID gid = parse(groupId);
        OddOneOutGroup group = gid == null ? null : set.group(gid).orElse(null);
        if (group == null) {
            throw new IllegalArgumentException("Ese grupo no es de esta lista.");
        }
        UUID iid = parse(itemId);
        if (iid == null || group.item(iid).isEmpty()) {
            throw new IllegalArgumentException("Ese elemento no es de este grupo.");
        }
        return new Judgement(group.intruderId().equals(iid), group.intruderId(), group.explanation());
    }

    private static UUID keepOrAssign(String raw, Set<UUID> ids) {
        UUID id = parse(raw);
        if (id == null || !ids.add(id)) {
            id = UUID.randomUUID();
            ids.add(id);
        }
        return id;
    }

    private static UUID parse(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}

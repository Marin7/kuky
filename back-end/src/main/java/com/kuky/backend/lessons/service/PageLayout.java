package com.kuky.backend.lessons.service;

import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.exception.GroupFullException;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * Pure validation of a lesson page's arrangement: the page's top-level blocks as rows (top to
 * bottom), each row a left-to-right list of 1..{@link #MAX_PER_ROW} block ids, plus, per GROUP
 * block, that group's own rows of children (1..{@link #MAX_GROUP_PER_ROW} per row, at most
 * {@link #MAX_GROUP_CHILDREN} children in all, never a group). An ACTIVITY block likewise lists its
 * children, but only BUTTON blocks (its answers), one per row, at most
 * {@link ActivityContent#MAX_ANSWERS}. Every block of the page must appear
 * exactly once, in a row or in one group's rows. Mirrored by {@code MAX_PER_ROW},
 * {@code GROUP_MAX_PER_ROW} and {@code GROUP_MAX_CHILDREN} in
 * {@code front-end/src/lib/pageLayout.ts} — keep identical.
 */
public final class PageLayout {

    public static final int MAX_PER_ROW = 3;
    public static final int MAX_GROUP_PER_ROW = 2;
    public static final int MAX_GROUP_CHILDREN = 10;

    private static final String MISMATCH =
            "La disposición debe contener exactamente los bloques de la página, sin repetir.";

    private PageLayout() {}

    /** Rows only (no groups): throws {@link IllegalArgumentException} (→ 422) on any mismatch. */
    public static void validate(List<List<UUID>> rows, Set<UUID> existingIds) {
        Set<UUID> seen = validateRows(rows, MAX_PER_ROW);
        if (!seen.equals(existingIds)) {
            throw new IllegalArgumentException(MISMATCH);
        }
    }

    /**
     * Rows and groups. {@code typeById} maps every block id of the page to its type. A group over
     * {@link #MAX_GROUP_CHILDREN} is a {@link GroupFullException} (→ 409); everything else is a 422.
     */
    public static void validate(List<List<UUID>> rows, Map<UUID, List<List<UUID>>> groups,
                                Map<UUID, String> typeById) {
        Set<UUID> seen = validateRows(rows, MAX_PER_ROW);
        Set<UUID> topLevel = new HashSet<>(seen);
        if (groups != null) {
            for (Map.Entry<UUID, List<List<UUID>>> entry : groups.entrySet()) {
                UUID groupId = entry.getKey();
                String containerType = groupId == null ? null : typeById.get(groupId);
                boolean activity = "ACTIVITY".equals(containerType);
                if (groupId == null || !topLevel.contains(groupId)
                        || !(activity || "GROUP".equals(containerType))) {
                    throw new IllegalArgumentException(
                            "Solo un grupo o una actividad de la página puede tener elementos.");
                }
                List<List<UUID>> childRows = entry.getValue() == null ? List.of() : entry.getValue();
                Set<UUID> children = validateRows(childRows, activity ? 1 : MAX_GROUP_PER_ROW);
                for (UUID id : children) {
                    if (!seen.add(id)) {
                        throw new IllegalArgumentException(MISMATCH);
                    }
                    String childType = typeById.get(id);
                    if ("GROUP".equals(childType) || "ACTIVITY".equals(childType)
                            || "FILL_ANSWER".equals(childType) || "TRUE_FALSE".equals(childType)
                            || "DRAG_DROP".equals(childType)) {
                        throw new IllegalArgumentException(
                                "Un grupo o una actividad no puede estar dentro de otro.");
                    }
                    if (activity && !"BUTTON".equals(childType)) {
                        throw new IllegalArgumentException(
                                "Una actividad solo contiene botones (sus respuestas).");
                    }
                }
                if (activity ? children.size() > ActivityContent.MAX_ANSWERS
                        : children.size() > MAX_GROUP_CHILDREN) {
                    throw activity ? new ActivityFullException() : new GroupFullException();
                }
            }
        }
        if (!seen.equals(typeById.keySet())) {
            throw new IllegalArgumentException(MISMATCH);
        }
    }

    private static Set<UUID> validateRows(List<List<UUID>> rows, int maxPerRow) {
        Set<UUID> seen = new HashSet<>();
        for (List<UUID> row : rows) {
            if (row == null || row.isEmpty()) {
                throw new IllegalArgumentException("Una fila no puede estar vacía.");
            }
            if (row.size() > maxPerRow) {
                throw new IllegalArgumentException(
                        "Una fila no puede tener más de " + maxPerRow + " elementos.");
            }
            for (UUID id : row) {
                if (id == null || !seen.add(id)) {
                    throw new IllegalArgumentException(MISMATCH);
                }
            }
        }
        return seen;
    }
}

package com.kuky.backend.lessons.service;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Pure validation of a lesson page's arrangement: the page's blocks as rows (top to bottom), each
 * row a left-to-right list of 1..{@link #MAX_PER_ROW} block ids. Mirrored by {@code MAX_PER_ROW}
 * in {@code front-end/src/lib/pageLayout.ts} — keep identical.
 */
public final class PageLayout {

    public static final int MAX_PER_ROW = 3;

    private PageLayout() {}

    /** Throws {@link IllegalArgumentException} (→ 422) unless {@code rows} holds every id once. */
    public static void validate(List<List<UUID>> rows, Set<UUID> existingIds) {
        Set<UUID> seen = new HashSet<>();
        for (List<UUID> row : rows) {
            if (row == null || row.isEmpty()) {
                throw new IllegalArgumentException("Una fila no puede estar vacía.");
            }
            if (row.size() > MAX_PER_ROW) {
                throw new IllegalArgumentException(
                        "Una fila no puede tener más de " + MAX_PER_ROW + " elementos.");
            }
            for (UUID id : row) {
                if (id == null || !seen.add(id)) {
                    throw new IllegalArgumentException(
                            "La disposición debe contener exactamente los bloques de la página, sin repetir.");
                }
            }
        }
        if (!seen.equals(existingIds)) {
            throw new IllegalArgumentException(
                    "La disposición debe contener exactamente los bloques de la página, sin repetir.");
        }
    }
}

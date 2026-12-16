package com.kuky.backend.games.model;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A set of the two-box sorting game (specs 093, 094): its kind (fixed at creation), an optional
 * topic and its 10–60 items. {@code displayOrder} counts within the kind.
 */
public record ChoiceSortSet(UUID id, SortKind kind, String topic, List<ChoiceSortItem> items, int displayOrder,
                            Instant createdAt, Instant updatedAt) {

    /** Identifies this version of the set; a round is played against one version only. */
    public String version() {
        return updatedAt.toString();
    }

    public Optional<ChoiceSortItem> item(UUID itemId) {
        return items.stream().filter(i -> i.id().equals(itemId)).findFirst();
    }
}

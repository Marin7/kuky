package com.kuky.backend.games.model;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * A group of an odd-one-out set (spec 095): four items, one of them the intruder, and an optional
 * explanation ({@code ""} = none). The intruder and the explanation are the answer.
 */
public record OddOneOutGroup(UUID id, List<OddOneOutItem> items, UUID intruderId, String explanation) {

    public Optional<OddOneOutItem> item(UUID itemId) {
        return items.stream().filter(i -> i.id().equals(itemId)).findFirst();
    }

    /** The position (0-based) of the intruder among the items. */
    public int intruderIndex() {
        for (int i = 0; i < items.size(); i++) {
            if (items.get(i).id().equals(intruderId)) return i;
        }
        throw new IllegalStateException("A group without its intruder: " + id);
    }
}

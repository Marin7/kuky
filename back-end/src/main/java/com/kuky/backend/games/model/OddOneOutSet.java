package com.kuky.backend.games.model;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** A set of the game "El intruso" (spec 095): an optional topic and 5–30 groups. */
public record OddOneOutSet(UUID id, String topic, List<OddOneOutGroup> groups, int displayOrder,
                           Instant createdAt, Instant updatedAt) {

    /** Identifies this version of the set; a round is played against one version only. */
    public String version() {
        return updatedAt.toString();
    }

    public Optional<OddOneOutGroup> group(UUID groupId) {
        return groups.stream().filter(g -> g.id().equals(groupId)).findFirst();
    }
}

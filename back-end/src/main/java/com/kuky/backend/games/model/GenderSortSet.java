package com.kuky.backend.games.model;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** A word set of "¿El o la?" (spec 093): an optional topic and its 10–60 nouns. */
public record GenderSortSet(UUID id, String topic, List<GenderSortWord> words, int displayOrder,
                            Instant createdAt, Instant updatedAt) {

    /** Identifies this version of the set; a round is played against one version only. */
    public String version() {
        return updatedAt.toString();
    }

    public Optional<GenderSortWord> word(UUID wordId) {
        return words.stream().filter(w -> w.id().equals(wordId)).findFirst();
    }
}

package com.kuky.backend.games.model;

import java.time.Instant;
import java.util.UUID;

/** One word of "Adivina la palabra": the (normalized, upper-case) word and its clue. */
public record GuessWord(UUID id, String word, String description, int displayOrder,
                        Instant createdAt, Instant updatedAt) {

    /** Identifies this version of the word; a round is played against one version only. */
    public String version() {
        return updatedAt.toString();
    }
}

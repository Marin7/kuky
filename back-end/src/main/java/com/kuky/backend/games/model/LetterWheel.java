package com.kuky.backend.games.model;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** A wheel of "La rueda de letras" (spec 092): an optional topic and its 10–27 letters in play. */
public record LetterWheel(UUID id, String topic, List<WheelLetter> letters, int displayOrder,
                          Instant createdAt, Instant updatedAt) {

    /** Identifies this version of the wheel; a game is played against one version only. */
    public String version() {
        return updatedAt.toString();
    }
}

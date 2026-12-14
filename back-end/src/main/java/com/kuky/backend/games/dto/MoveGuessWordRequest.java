package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotNull;

/** Move a word to a 1-based position (clamped to the list). */
public record MoveGuessWordRequest(@NotNull(message = "Indica la posición.") Integer position) {
}

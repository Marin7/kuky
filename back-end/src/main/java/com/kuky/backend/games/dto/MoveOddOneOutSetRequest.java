package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotNull;

/** Move a set to a 1-based position (clamped to the list). */
public record MoveOddOneOutSetRequest(@NotNull(message = "Indica la posición.") Integer position) {
}

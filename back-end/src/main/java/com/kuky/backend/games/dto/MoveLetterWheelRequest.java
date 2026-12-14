package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotNull;

/** Move a wheel to a 1-based position (clamped to the list). */
public record MoveLetterWheelRequest(@NotNull(message = "Indica la posición.") Integer position) {
}

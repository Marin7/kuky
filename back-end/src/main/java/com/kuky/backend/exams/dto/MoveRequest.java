package com.kuky.backend.exams.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record MoveRequest(@NotNull(message = "Elige un examen.") UUID slotId) {
}

package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** The whole move history of a round, replayed by the server on every request. */
public record PlayRequest(
        @NotBlank(message = "Falta la versión de la palabra.") String version,
        @NotNull(message = "Faltan las jugadas.") List<MoveDto> moves) {
}

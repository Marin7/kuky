package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** The whole answer history of a game, judged by the server on every request. */
public record WheelPlayRequest(
        @NotBlank(message = "Falta la versión de la rueda.") String version,
        @NotNull(message = "Faltan las respuestas.") List<WheelAnswerDto> answers,
        boolean end) {
}

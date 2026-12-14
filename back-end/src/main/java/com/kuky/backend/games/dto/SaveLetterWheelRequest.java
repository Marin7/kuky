package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/** Create or edit a wheel. Topic and letters are normalized (and checked) by LetterWheelRules. */
public record SaveLetterWheelRequest(
        @Size(max = 200, message = "El tema es demasiado largo.") String topic,
        @NotNull(message = "Faltan las letras de la rueda.") List<WheelLetterDto> letters) {
}

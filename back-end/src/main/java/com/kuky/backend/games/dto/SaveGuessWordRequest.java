package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Create or edit a word. The word is normalized (and checked) by GuessWordRules. */
public record SaveGuessWordRequest(
        @NotBlank(message = "Escribe la palabra.")
        @Size(max = 60, message = "La palabra es demasiado larga.") String word,
        @NotBlank(message = "Escribe la descripción.")
        @Size(max = 300, message = "La descripción puede tener como máximo 300 caracteres.") String description) {
}

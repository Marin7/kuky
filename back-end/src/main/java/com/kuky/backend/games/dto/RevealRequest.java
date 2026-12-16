package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotBlank;

/** The end of a round: asks for every word's article. */
public record RevealRequest(@NotBlank(message = "Falta la versión de la lista.") String version) {
}

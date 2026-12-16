package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotBlank;

/** One sort: put the item {@code itemId} into {@code choice} (e.g. "EL" or "ESTAR"). */
public record SortRequest(
        @NotBlank(message = "Falta la versión de la lista.") String version,
        @NotBlank(message = "Falta el elemento.") String itemId,
        @NotBlank(message = "Elige una respuesta.") String choice) {
}

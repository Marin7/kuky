package com.kuky.backend.games.dto;

import jakarta.validation.constraints.NotBlank;

/** One pick: the item {@code itemId} is the intruder of the group {@code groupId} (spec 095). */
public record PickRequest(
        @NotBlank(message = "Falta la versión de la lista.") String version,
        @NotBlank(message = "Falta el grupo.") String groupId,
        @NotBlank(message = "Falta el elemento.") String itemId) {
}

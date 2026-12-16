package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.Article;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/** One sort of "¿El o la?": put the word {@code wordId} into {@code article}. */
public record SortRequest(
        @NotBlank(message = "Falta la versión de la lista.") String version,
        @NotBlank(message = "Falta la palabra.") String wordId,
        @NotNull(message = "Elige el o la.") Article article) {
}

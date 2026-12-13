package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Spec 090: the text the teacher pasted (one {@code kuky-activity} JSON document, possibly in a code fence). */
public record ActivityImportRequest(
        @NotBlank(message = "Pega el JSON de la actividad.")
        @Size(max = 200_000, message = "El texto no puede superar los 200000 caracteres.")
        String text) {}

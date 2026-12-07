package com.kuky.backend.exams.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

/** {@code date} + {@code time} are Romanian wall-clock values. */
public record ExamSlotRequest(
        @NotNull(message = "La fecha es obligatoria.") LocalDate date,
        @NotNull(message = "La hora es obligatoria.")
        @Pattern(regexp = "([01][0-9]|2[0-3]):[0-5][0-9]", message = "La hora debe tener el formato HH:mm.") String time,
        @NotBlank(message = "El aula es obligatoria.")
        @Size(max = 100, message = "El aula no puede superar los 100 caracteres.") String classroom,
        @NotNull(message = "La capacidad es obligatoria.")
        @Min(value = 1, message = "La capacidad debe ser al menos 1.")
        @Max(value = 1000, message = "La capacidad no puede superar 1000.") Integer capacity) {
}

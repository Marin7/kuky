package com.kuky.backend.exams.dto;

import com.kuky.backend.exams.model.ExamLevel;
import com.kuky.backend.exams.model.ExamType;
import com.kuky.backend.exams.model.StudyYear;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/** Teacher adds a student to a slot by hand (FR-021): the same fields as the public form, all required. */
public record RegistrantRequest(
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.") String firstName,
        @NotBlank(message = "Los apellidos son obligatorios.")
        @Size(max = 100, message = "Los apellidos no pueden superar los 100 caracteres.") String lastName,
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Size(max = 254, message = "El correo electrónico es demasiado largo.") String email,
        @NotBlank(message = "La facultad es obligatoria.")
        @Size(max = 150, message = "La facultad no puede superar los 150 caracteres.") String faculty,
        @NotBlank(message = "La especialidad es obligatoria.")
        @Size(max = 150, message = "La especialidad no puede superar los 150 caracteres.") String specialization,
        @NotNull(message = "Elige el año de estudio.") StudyYear studyYear,
        @NotNull(message = "Elige el tipo de examen.") ExamType examType,
        @NotNull(message = "Elige el nivel.") ExamLevel level) {
}

package com.kuky.backend.exams.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Teacher adds a student to a slot by hand (FR-021). */
public record RegistrantRequest(
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.") String firstName,
        @NotBlank(message = "Los apellidos son obligatorios.")
        @Size(max = 100, message = "Los apellidos no pueden superar los 100 caracteres.") String lastName,
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Size(max = 254, message = "El correo electrónico es demasiado largo.") String email) {
}

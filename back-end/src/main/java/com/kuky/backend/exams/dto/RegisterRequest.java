package com.kuky.backend.exams.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record RegisterRequest(
        @NotNull(message = "Elige un examen.") UUID slotId,
        @NotBlank(message = "El nombre es obligatorio.")
        @Size(max = 100, message = "El nombre no puede superar los 100 caracteres.") String firstName,
        @NotBlank(message = "Los apellidos son obligatorios.")
        @Size(max = 100, message = "Los apellidos no pueden superar los 100 caracteres.") String lastName,
        @NotBlank(message = "El correo electrónico es obligatorio.")
        @Size(max = 254, message = "El correo electrónico es demasiado largo.") String email) {
}

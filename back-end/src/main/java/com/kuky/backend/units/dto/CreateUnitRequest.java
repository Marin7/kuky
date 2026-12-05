package com.kuky.backend.units.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateUnitRequest(
        @NotBlank @Size(max = 100) String title,
        @NotBlank @Size(max = 300) String description
) {}

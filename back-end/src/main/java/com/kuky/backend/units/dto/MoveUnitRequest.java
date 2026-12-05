package com.kuky.backend.units.dto;

import jakarta.validation.constraints.NotBlank;

public record MoveUnitRequest(@NotBlank String courseId) {}

package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateLessonRequest(
        @NotBlank @Size(max = 100) String title,
        @NotBlank @Size(max = 300) String description
) {}

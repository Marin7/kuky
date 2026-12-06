package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** {@code kind} is optional: {@code REGULAR} (default) or {@code THEORY}. */
public record CreateLessonRequest(
        @NotBlank @Size(max = 100) String title,
        @NotBlank @Size(max = 300) String description,
        @Size(max = 10) String kind
) {}

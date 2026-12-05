package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** The description is optional: absent/null is stored as an empty string. */
public record LessonPageRequest(
        @NotBlank @Size(max = 100) String title,
        @Size(max = 300) String description
) {}

package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RenameLessonAudioRequest(@NotBlank @Size(max = 100) String name) {}

package com.kuky.backend.lessons.dto;

import java.util.UUID;

/** Public view of a lesson page. */
public record LessonPageResponse(UUID id, String title, String description) {}

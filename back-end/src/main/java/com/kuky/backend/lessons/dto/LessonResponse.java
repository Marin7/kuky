package com.kuky.backend.lessons.dto;

import java.util.UUID;

/** Public view of a lesson (unit page). */
public record LessonResponse(UUID id, String title, String description) {}

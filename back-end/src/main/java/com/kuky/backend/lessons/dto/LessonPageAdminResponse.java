package com.kuky.backend.lessons.dto;

import java.time.Instant;
import java.util.UUID;

/** {@code position} is 1-based (display_order + 1). */
public record LessonPageAdminResponse(UUID id, UUID lessonId, String title, String description,
                                      int position, Instant createdAt, Instant updatedAt) {}

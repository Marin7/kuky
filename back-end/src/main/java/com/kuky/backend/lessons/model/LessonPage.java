package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.UUID;

/** A page of a lesson. {@code displayOrder} is contiguous (0..n-1) within its lesson. */
public record LessonPage(UUID id, UUID lessonId, String title, String description,
                         int displayOrder, Instant createdAt, Instant updatedAt) {}

package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.UUID;

/**
 * A teaching session of a unit. {@code displayOrder} is contiguous (0..n-1) within its unit.
 * {@code kind} is fixed at creation.
 */
public record Lesson(UUID id, UUID unitId, String title, String description, LessonKind kind,
                     int displayOrder, Instant createdAt, Instant updatedAt) {}

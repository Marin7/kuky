package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.UUID;

/** A teaching session of a unit. {@code displayOrder} is contiguous (0..n-1) within its unit. */
public record Lesson(UUID id, UUID unitId, String title, String description,
                     int displayOrder, Instant createdAt, Instant updatedAt) {}

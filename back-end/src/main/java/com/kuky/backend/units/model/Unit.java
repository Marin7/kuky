package com.kuky.backend.units.model;

import java.time.Instant;
import java.util.UUID;

/** A themed block of a course. {@code displayOrder} is contiguous (0..n-1) within its course. */
public record Unit(UUID id, String courseId, String title, String description,
                   int displayOrder, Instant createdAt, Instant updatedAt) {}

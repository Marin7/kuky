package com.kuky.backend.lessons.dto;

import java.time.Instant;
import java.util.UUID;

/** Teacher view of a library image (no bytes). */
public record LessonImageResponse(UUID id, String fileName, String contentType, int byteSize,
                                  int version, int usageCount, Instant createdAt, Instant updatedAt) {}

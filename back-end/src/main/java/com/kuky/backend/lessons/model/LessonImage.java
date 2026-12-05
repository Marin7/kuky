package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.UUID;

/** Library image metadata (never the bytes). {@code usageCount} = blocks referencing it. */
public record LessonImage(UUID id, String fileName, String contentType, int byteSize, int version,
                          int usageCount, Instant createdAt, Instant updatedAt) {}

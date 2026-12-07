package com.kuky.backend.lessons.dto;

import java.time.Instant;
import java.util.UUID;

/** Teacher view of a library audio clip (no bytes). {@code durationMs} may be null. */
public record LessonAudioResponse(UUID id, String name, String fileName, String contentType, int byteSize,
                                  Integer durationMs, int version, int usageCount, Instant createdAt,
                                  Instant updatedAt) {}

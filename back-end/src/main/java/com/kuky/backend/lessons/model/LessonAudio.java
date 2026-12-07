package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.UUID;

/**
 * Library audio clip metadata (never the bytes). {@code durationMs} is browser-measured and may be null;
 * {@code usageCount} = blocks referencing it in a page's draft and/or published version (each block once).
 */
public record LessonAudio(UUID id, String name, String fileName, String contentType, int byteSize,
                          Integer durationMs, int version, int usageCount, Instant createdAt,
                          Instant updatedAt) {}

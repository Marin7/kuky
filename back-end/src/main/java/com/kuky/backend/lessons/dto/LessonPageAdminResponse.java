package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.LessonKind;

import java.time.Instant;
import java.util.UUID;

/** {@code position} is 1-based (display_order + 1); {@code lessonKind} is the owning lesson's kind. */
public record LessonPageAdminResponse(UUID id, UUID lessonId, LessonKind lessonKind, String title,
                                      String description, int position, Instant createdAt,
                                      Instant updatedAt) {}

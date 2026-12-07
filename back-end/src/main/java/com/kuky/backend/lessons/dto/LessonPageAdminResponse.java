package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.model.LessonPageStatus;

import java.time.Instant;
import java.util.UUID;

/**
 * A lesson page for the teacher: the DRAFT title/description, its position, and its publication
 * state (spec 079: {@code publishedAt} null while never published). {@code translations} is the draft's
 * optional Romanian/English title/description (spec 082; {@code null} = none).
 */
public record LessonPageAdminResponse(UUID id, UUID lessonId, LessonKind lessonKind, String title,
                                      String description, int position, Instant createdAt,
                                      Instant updatedAt, LessonPageStatus status, Instant publishedAt,
                                      JsonNode translations) {}

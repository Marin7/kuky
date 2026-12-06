package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.LessonKind;

import java.time.Instant;
import java.util.UUID;

public record LessonAdminResponse(UUID id, UUID unitId, String title, String description,
                                  LessonKind kind, int position, Instant createdAt, Instant updatedAt) {}

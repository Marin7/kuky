package com.kuky.backend.lessons.dto;

import java.time.Instant;
import java.util.UUID;

public record LessonAdminResponse(UUID id, UUID unitId, String title, String description,
                                  int position, Instant createdAt, Instant updatedAt) {}

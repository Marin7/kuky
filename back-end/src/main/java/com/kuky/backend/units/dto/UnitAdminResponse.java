package com.kuky.backend.units.dto;

import java.time.Instant;
import java.util.UUID;

public record UnitAdminResponse(UUID id, String courseId, String title, String description,
                                int position, Instant createdAt, Instant updatedAt) {}

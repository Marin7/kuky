package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

/** Teacher view of a content block; {@code position} is 1-based. */
public record PageBlockAdminResponse(UUID id, UUID lessonPageId, String type, JsonNode content,
                                     int position, Instant createdAt, Instant updatedAt) {}

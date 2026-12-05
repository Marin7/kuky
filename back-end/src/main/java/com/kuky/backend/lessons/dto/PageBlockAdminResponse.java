package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

/** Teacher view of a content block; {@code position} and {@code row} are 1-based. */
public record PageBlockAdminResponse(UUID id, UUID lessonPageId, String type, JsonNode content,
                                     int position, int row, Instant createdAt, Instant updatedAt) {}

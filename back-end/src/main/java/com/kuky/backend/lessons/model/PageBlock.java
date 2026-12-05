package com.kuky.backend.lessons.model;

import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

/** A content block of a lesson page. {@code displayOrder} is contiguous (0..n-1) within its page. */
public record PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                        int displayOrder, Instant createdAt, Instant updatedAt) {}

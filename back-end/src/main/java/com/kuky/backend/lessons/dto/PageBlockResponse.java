package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.UUID;

/** Public view of a content block; {@code content} is already normalized. */
public record PageBlockResponse(UUID id, String type, JsonNode content) {}

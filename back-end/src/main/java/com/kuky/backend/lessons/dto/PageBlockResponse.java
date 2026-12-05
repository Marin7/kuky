package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.UUID;

/**
 * Public view of a content block; {@code content} is already normalized. {@code row} is the
 * 1-based row number: blocks with the same value sit side by side, left to right in array order.
 */
public record PageBlockResponse(UUID id, String type, JsonNode content, int row) {}

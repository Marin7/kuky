package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/** {@code imageId}, when present on an IMAGE block, swaps its library image. */
public record UpdatePageBlockRequest(@NotNull JsonNode content, UUID imageId) {}

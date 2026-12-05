package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/** {@code imageId} is required for {@code IMAGE} blocks and rejected for {@code TEXT}. */
public record CreatePageBlockRequest(@NotBlank String type, @NotNull JsonNode content, UUID imageId) {}

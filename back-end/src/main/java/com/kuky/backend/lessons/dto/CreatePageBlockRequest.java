package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

/**
 * {@code imageId} is required for {@code IMAGE} blocks and rejected for every other type.
 * {@code parentId}, when present, appends the block last inside that {@code GROUP} block (rejected
 * for a {@code GROUP} itself, since groups never nest).
 */
public record CreatePageBlockRequest(@NotBlank String type, @NotNull JsonNode content, UUID imageId,
                                     UUID parentId) {}

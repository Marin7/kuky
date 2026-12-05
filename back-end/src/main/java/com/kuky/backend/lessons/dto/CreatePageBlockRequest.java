package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreatePageBlockRequest(@NotBlank String type, @NotNull JsonNode content) {}

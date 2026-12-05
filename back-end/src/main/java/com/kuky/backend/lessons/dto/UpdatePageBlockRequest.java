package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotNull;

public record UpdatePageBlockRequest(@NotNull JsonNode content) {}

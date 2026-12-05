package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

/** The page's full list of block ids in the desired order. */
public record ReorderPageBlocksRequest(@NotNull List<UUID> ids) {}

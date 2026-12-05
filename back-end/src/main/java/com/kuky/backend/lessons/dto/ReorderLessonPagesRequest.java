package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

/** The lesson's full list of page ids in the desired order. */
public record ReorderLessonPagesRequest(@NotNull List<UUID> orderedIds) {}

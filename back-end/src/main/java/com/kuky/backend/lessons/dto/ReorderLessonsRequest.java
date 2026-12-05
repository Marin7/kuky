package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

public record ReorderLessonsRequest(@NotNull List<UUID> orderedIds) {}

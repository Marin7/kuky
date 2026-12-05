package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record MoveLessonRequest(@NotNull UUID unitId) {}

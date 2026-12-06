package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.LessonKind;

import java.util.UUID;

/** Public view of a lesson (unit page). */
public record LessonResponse(UUID id, String title, String description, LessonKind kind) {}

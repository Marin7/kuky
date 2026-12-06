package com.kuky.backend.progress.dto;

import java.util.List;
import java.util.UUID;

/** The signed-in account's progress in a unit: totals plus every lesson in order (empty ones too). */
public record UnitProgressResponse(UUID unitId, int completedPages, int totalPages,
                                   List<LessonProgress> lessons) {

    public record LessonProgress(UUID lessonId, int completedPages, int totalPages) {}
}

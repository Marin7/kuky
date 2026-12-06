package com.kuky.backend.progress.dto;

import java.util.List;
import java.util.UUID;

/** The signed-in account's progress in a course: totals plus every unit in order (empty ones too). */
public record CourseProgressResponse(String courseId, int completedPages, int totalPages,
                                     List<UnitProgress> units) {

    public record UnitProgress(UUID unitId, int completedPages, int totalPages) {}
}

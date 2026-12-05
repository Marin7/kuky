package com.kuky.backend.lessons.dto;

import java.util.List;
import java.util.UUID;

/** Public unit page: the unit (with its course, for the back link) and its ordered lessons. */
public record UnitLessonsResponse(UnitInfo unit, List<LessonResponse> lessons) {

    public record UnitInfo(UUID id, String title, String description, String courseId, String courseName) {}
}

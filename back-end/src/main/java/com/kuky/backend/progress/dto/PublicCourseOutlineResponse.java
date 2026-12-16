package com.kuky.backend.progress.dto;

import java.util.List;
import java.util.UUID;

/**
 * Spec 096: the course's published structure for everyone, signed in or not — units, lessons and
 * published pages in reading order, with no completion data and no counts. Units and lessons without
 * published pages are left out, exactly like {@link CourseOutlineResponse}. Signed-out visitors
 * combine it in the browser with the pages they completed there.
 */
public record PublicCourseOutlineResponse(String courseId, String courseName, List<UnitOutline> units) {

    public record UnitOutline(UUID unitId, String title, List<LessonOutline> lessons) {}

    public record LessonOutline(UUID lessonId, String title, String kind, List<PageOutline> pages) {}

    public record PageOutline(UUID pageId, String title) {}
}

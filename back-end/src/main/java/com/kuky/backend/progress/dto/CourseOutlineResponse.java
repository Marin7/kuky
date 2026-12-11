package com.kuky.backend.progress.dto;

import java.util.List;
import java.util.UUID;

/**
 * The whole course as the signed-in learner moves through it: every unit, lesson and published page
 * in order, each page marked completed or not, with page totals per unit and lesson. Units and
 * lessons without published pages are left out — there is nothing in them to visit. Feeds the
 * course outline shown left of a lesson page on wide screens.
 */
public record CourseOutlineResponse(String courseId, String courseName, int completedPages, int totalPages,
                                    List<UnitOutline> units) {

    public record UnitOutline(UUID unitId, String title, int completedPages, int totalPages,
                              List<LessonOutline> lessons) {}

    public record LessonOutline(UUID lessonId, String title, String kind, int completedPages, int totalPages,
                                List<PageOutline> pages) {}

    public record PageOutline(UUID pageId, String title, boolean completed) {}
}

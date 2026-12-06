package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.LessonKind;

import java.util.List;
import java.util.UUID;

/** Public lesson view: the lesson with its unit/course breadcrumb and every page, in order. */
public record LessonViewResponse(LessonInfo lesson, List<LessonPageResponse> pages) {

    public record LessonInfo(UUID id, String title, String description, LessonKind kind,
                             UUID unitId, String unitTitle, String courseId, String courseName) {}
}

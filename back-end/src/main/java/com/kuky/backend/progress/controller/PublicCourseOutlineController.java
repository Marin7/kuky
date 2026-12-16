package com.kuky.backend.progress.controller;

import com.kuky.backend.progress.dto.PublicCourseOutlineResponse;
import com.kuky.backend.progress.service.ProgressService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * Spec 096: the public, read-only course outline (structure only, no completions), opened by the
 * existing {@code GET /api/v1/courses/**} rule in SecurityConfig. It lives in the progress package
 * because it follows the same rules as the own-account outline (published pages only, reading order,
 * empty units and lessons left out).
 */
@RestController
public class PublicCourseOutlineController {

    private final ProgressService service;

    public PublicCourseOutlineController(ProgressService service) {
        this.service = service;
    }

    @GetMapping("/api/v1/courses/{courseId}/outline")
    public PublicCourseOutlineResponse outline(@PathVariable String courseId) {
        return service.publicCourseOutline(courseId);
    }
}

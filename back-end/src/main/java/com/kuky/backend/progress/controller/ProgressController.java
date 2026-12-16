package com.kuky.backend.progress.controller;

import com.kuky.backend.progress.dto.BulkCompletionRequest;
import com.kuky.backend.progress.dto.BulkCompletionResponse;
import com.kuky.backend.progress.dto.CourseOutlineResponse;
import com.kuky.backend.progress.dto.CourseProgressResponse;
import com.kuky.backend.progress.dto.LessonProgressResponse;
import com.kuky.backend.progress.dto.PageCompletionResponse;
import com.kuky.backend.progress.dto.UnitProgressResponse;
import com.kuky.backend.progress.service.ProgressService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * The signed-in account's own course progress (spec 078). Under {@code /api/v1/me/**}, which
 * SecurityConfig requires to be authenticated. The account is always the authenticated principal —
 * there is no path or body user id, so no one can read or change another account's progress.
 * Path ids are parsed leniently: a malformed id answers the matching 404.
 */
@RestController
@RequestMapping("/api/v1/me/progress")
public class ProgressController {

    private final ProgressService service;

    public ProgressController(ProgressService service) {
        this.service = service;
    }

    /** Idempotent: records the page as completed; repeating it returns the original completedAt. */
    @PutMapping("/pages/{pageId}")
    public PageCompletionResponse complete(@AuthenticationPrincipal String email, @PathVariable String pageId) {
        return service.markCompleted(email, pageId);
    }

    /**
     * Spec 096: carries pages completed in this browser into the account. Own account only (no user
     * id anywhere), idempotent and insert-only; malformed, unknown and unpublished ids are skipped.
     */
    @PutMapping("/pages")
    public BulkCompletionResponse completeMany(@AuthenticationPrincipal String email,
                                               @Valid @RequestBody BulkCompletionRequest request) {
        return service.markCompletedBulk(email, request.pageIds());
    }

    @GetMapping("/courses/{courseId}")
    public CourseProgressResponse course(@AuthenticationPrincipal String email, @PathVariable String courseId) {
        return service.course(email, courseId);
    }

    /** The whole course (units → lessons → published pages) with this account's completed pages. */
    @GetMapping("/courses/{courseId}/outline")
    public CourseOutlineResponse courseOutline(@AuthenticationPrincipal String email, @PathVariable String courseId) {
        return service.courseOutline(email, courseId);
    }

    @GetMapping("/units/{unitId}")
    public UnitProgressResponse unit(@AuthenticationPrincipal String email, @PathVariable String unitId) {
        return service.unit(email, unitId);
    }

    @GetMapping("/lessons/{lessonId}")
    public LessonProgressResponse lesson(@AuthenticationPrincipal String email, @PathVariable String lessonId) {
        return service.lesson(email, lessonId);
    }
}

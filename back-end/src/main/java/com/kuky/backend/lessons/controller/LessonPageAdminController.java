package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.LessonPageAdminResponse;
import com.kuky.backend.lessons.dto.LessonPagePreviewResponse;
import com.kuky.backend.lessons.dto.LessonPageRequest;
import com.kuky.backend.lessons.dto.ReorderLessonPagesRequest;
import com.kuky.backend.lessons.dto.UpdatePresentationRequest;
import com.kuky.backend.lessons.dto.UpdateVocabularyRequest;
import com.kuky.backend.lessons.service.LessonPageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

/** Teacher-only: everything under {@code /api/v1/admin/**} requires ADMIN (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/admin")
public class LessonPageAdminController {

    private final LessonPageService service;

    public LessonPageAdminController(LessonPageService service) {
        this.service = service;
    }

    @GetMapping("/lessons/{lessonId}/pages")
    public List<LessonPageAdminResponse> list(@PathVariable UUID lessonId) {
        return service.listAdmin(lessonId);
    }

    @PostMapping("/lessons/{lessonId}/pages")
    public ResponseEntity<LessonPageAdminResponse> create(@PathVariable UUID lessonId,
                                                          @Valid @RequestBody LessonPageRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(lessonId, req));
    }

    @PutMapping("/lessons/{lessonId}/pages/order")
    public List<LessonPageAdminResponse> reorder(@PathVariable UUID lessonId,
                                                 @Valid @RequestBody ReorderLessonPagesRequest req) {
        return service.reorder(lessonId, req.orderedIds());
    }

    @GetMapping("/lesson-pages/{id}")
    public LessonPageAdminResponse get(@PathVariable UUID id) {
        return service.getAdmin(id);
    }

    @PutMapping("/lesson-pages/{id}")
    public LessonPageAdminResponse update(@PathVariable UUID id,
                                          @Valid @RequestBody LessonPageRequest req) {
        return service.update(id, req);
    }

    /** Spec 084: replaces the page's draft vocabulary list (the whole list, in order). */
    @PutMapping("/lesson-pages/{id}/vocabulary")
    public LessonPageAdminResponse updateVocabulary(@PathVariable UUID id,
                                                    @Valid @RequestBody UpdateVocabularyRequest req) {
        return service.updateVocabulary(id, req);
    }

    /** Spec 085: sets the page's draft presentation (FLOW | SLIDE). */
    @PutMapping("/lesson-pages/{id}/presentation")
    public LessonPageAdminResponse updatePresentation(@PathVariable UUID id,
                                                      @Valid @RequestBody UpdatePresentationRequest req) {
        return service.updatePresentation(id, req);
    }

    /** Spec 079: makes the saved draft the version visitors see. */
    @PostMapping("/lesson-pages/{id}/publish")
    public LessonPageAdminResponse publish(@PathVariable UUID id) {
        return service.publish(id);
    }

    /** Spec 079: resets the draft to the published version (409 if never published). */
    @PostMapping("/lesson-pages/{id}/discard")
    public LessonPageAdminResponse discard(@PathVariable UUID id) {
        return service.discard(id);
    }

    /** Spec 079: the draft in the public page shape, for "Vista previa". */
    @GetMapping("/lesson-pages/{id}/preview")
    public LessonPagePreviewResponse preview(@PathVariable UUID id) {
        return service.preview(id);
    }

    @DeleteMapping("/lesson-pages/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

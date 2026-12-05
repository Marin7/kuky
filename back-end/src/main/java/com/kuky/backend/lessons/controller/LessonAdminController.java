package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.CreateLessonRequest;
import com.kuky.backend.lessons.dto.LessonAdminResponse;
import com.kuky.backend.lessons.dto.MoveLessonRequest;
import com.kuky.backend.lessons.dto.ReorderLessonsRequest;
import com.kuky.backend.lessons.dto.UpdateLessonRequest;
import com.kuky.backend.lessons.service.LessonService;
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
public class LessonAdminController {

    private final LessonService service;

    public LessonAdminController(LessonService service) {
        this.service = service;
    }

    @GetMapping("/lessons")
    public List<LessonAdminResponse> list() {
        return service.listAll();
    }

    @PostMapping("/units/{unitId}/lessons")
    public ResponseEntity<LessonAdminResponse> create(@PathVariable UUID unitId,
                                                      @Valid @RequestBody CreateLessonRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.create(unitId, req));
    }

    @PutMapping("/units/{unitId}/lessons/order")
    public List<LessonAdminResponse> reorder(@PathVariable UUID unitId,
                                             @Valid @RequestBody ReorderLessonsRequest req) {
        return service.reorder(unitId, req.orderedIds());
    }

    @PutMapping("/lessons/{id}")
    public LessonAdminResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateLessonRequest req) {
        return service.update(id, req);
    }

    @PutMapping("/lessons/{id}/unit")
    public LessonAdminResponse move(@PathVariable UUID id, @Valid @RequestBody MoveLessonRequest req) {
        return service.moveToUnit(id, req.unitId());
    }

    @DeleteMapping("/lessons/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

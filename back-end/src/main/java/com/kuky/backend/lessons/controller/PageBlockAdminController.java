package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.CreatePageBlockRequest;
import com.kuky.backend.lessons.dto.PageBlockAdminResponse;
import com.kuky.backend.lessons.dto.PageLayoutRequest;
import com.kuky.backend.lessons.dto.UpdatePageBlockRequest;
import com.kuky.backend.lessons.service.PageBlockService;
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
public class PageBlockAdminController {

    private final PageBlockService service;

    public PageBlockAdminController(PageBlockService service) {
        this.service = service;
    }

    @GetMapping("/lesson-pages/{pageId}/blocks")
    public List<PageBlockAdminResponse> list(@PathVariable UUID pageId) {
        return service.listAdmin(pageId);
    }

    @PostMapping("/lesson-pages/{pageId}/blocks")
    public ResponseEntity<PageBlockAdminResponse> create(@PathVariable UUID pageId,
                                                         @Valid @RequestBody CreatePageBlockRequest req) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(service.create(pageId, req.type(), req.content(), req.imageId(), req.parentId()));
    }

    @PutMapping("/lesson-pages/{pageId}/blocks/layout")
    public List<PageBlockAdminResponse> layout(@PathVariable UUID pageId,
                                                @Valid @RequestBody PageLayoutRequest req) {
        return service.applyLayout(pageId, req.rows(), req.groups());
    }

    @PostMapping("/lesson-page-blocks/{id}/ungroup")
    public List<PageBlockAdminResponse> ungroup(@PathVariable UUID id) {
        return service.ungroup(id);
    }

    @PutMapping("/lesson-page-blocks/{id}")
    public PageBlockAdminResponse update(@PathVariable UUID id,
                                         @Valid @RequestBody UpdatePageBlockRequest req) {
        return service.update(id, req.content(), req.imageId());
    }

    @DeleteMapping("/lesson-page-blocks/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

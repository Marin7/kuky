package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.LessonImagePageResponse;
import com.kuky.backend.lessons.dto.LessonImageResponse;
import com.kuky.backend.lessons.service.LessonImageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

/** Teacher-only: everything under {@code /api/v1/admin/**} requires ADMIN (see SecurityConfig). */
@RestController
@RequestMapping("/api/v1/admin/lesson-images")
public class LessonImageAdminController {

    private final LessonImageService service;

    public LessonImageAdminController(LessonImageService service) {
        this.service = service;
    }

    @GetMapping
    public LessonImagePageResponse list(@RequestParam(value = "page", required = false) String page) {
        return service.list(page);
    }

    @PostMapping
    public ResponseEntity<LessonImageResponse> upload(@RequestParam("file") MultipartFile file) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.upload(file));
    }

    @PutMapping("/{id}/file")
    public LessonImageResponse replaceFile(@PathVariable UUID id,
                                           @RequestParam("file") MultipartFile file) {
        return service.replaceFile(id, file);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.LessonAudioPageResponse;
import com.kuky.backend.lessons.dto.LessonAudioResponse;
import com.kuky.backend.lessons.dto.RenameLessonAudioRequest;
import com.kuky.backend.lessons.service.LessonAudioService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.util.UUID;

/** Teacher-only audio library (spec 081): everything under {@code /api/v1/admin/**} requires ADMIN. */
@RestController
@RequestMapping("/api/v1/admin/lesson-audio")
public class LessonAudioAdminController {

    private final LessonAudioService service;

    public LessonAudioAdminController(LessonAudioService service) {
        this.service = service;
    }

    @GetMapping
    public LessonAudioPageResponse list(@RequestParam(value = "page", required = false) String page) {
        return service.list(page);
    }

    @PostMapping
    public ResponseEntity<LessonAudioResponse> upload(@RequestParam("file") MultipartFile file,
                                                      @RequestParam(value = "durationMs", required = false)
                                                      String durationMs) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.upload(file, durationMs));
    }

    @PutMapping("/{id}/file")
    public LessonAudioResponse replaceFile(@PathVariable UUID id,
                                           @RequestParam("file") MultipartFile file,
                                           @RequestParam(value = "durationMs", required = false)
                                           String durationMs) {
        return service.replaceFile(id, file, durationMs);
    }

    @PutMapping("/{id}")
    public LessonAudioResponse rename(@PathVariable UUID id, @Valid @RequestBody RenameLessonAudioRequest body) {
        return service.rename(id, body.name());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        service.delete(id);
        return ResponseEntity.noContent().build();
    }
}

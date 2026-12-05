package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.model.LessonImageFile;
import com.kuky.backend.lessons.service.LessonImageService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.UUID;

/**
 * Public image bytes (opened in SecurityConfig). The URL the app builds carries {@code ?v=version},
 * which changes whenever the file is replaced, so responses can be cached as immutable.
 */
@RestController
@RequestMapping("/api/v1/lesson-images")
public class LessonImageController {

    private final LessonImageService service;

    public LessonImageController(LessonImageService service) {
        this.service = service;
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<byte[]> content(@PathVariable UUID id,
                                          @RequestHeader(value = HttpHeaders.IF_NONE_MATCH,
                                                  required = false) String ifNoneMatch) {
        LessonImageFile file = service.getFile(id);
        String etag = "\"" + id + "-" + file.version() + "\"";
        CacheControl cache = CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable();
        if (etag.equals(ifNoneMatch)) {
            return ResponseEntity.status(HttpStatus.NOT_MODIFIED)
                    .eTag(etag).cacheControl(cache).build();
        }
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .eTag(etag)
                .cacheControl(cache)
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(file.data());
    }
}

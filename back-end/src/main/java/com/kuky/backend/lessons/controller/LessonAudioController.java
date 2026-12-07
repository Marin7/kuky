package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.exception.LessonAudioNotFoundException;
import com.kuky.backend.lessons.model.LessonAudioFile;
import com.kuky.backend.lessons.service.LessonAudioService;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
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
 * Public audio bytes (opened in SecurityConfig; spec 081). The URL the app builds carries
 * {@code ?v=version}, which changes whenever the recording is replaced, so responses are cached as
 * immutable. The body is a {@link Resource}, so Spring answers {@code Range} requests with 206 Partial
 * Content — Safari/iOS will not play audio from a server that ignores byte ranges.
 */
@RestController
@RequestMapping("/api/v1/lesson-audio")
public class LessonAudioController {

    private static final CacheControl CACHE = CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable();

    private final LessonAudioService service;

    public LessonAudioController(LessonAudioService service) {
        this.service = service;
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<Resource> content(@PathVariable UUID id,
                                            @RequestHeader(value = HttpHeaders.IF_NONE_MATCH,
                                                    required = false) String ifNoneMatch) {
        if (ifNoneMatch != null) {
            int version = service.findVersion(id).orElseThrow(LessonAudioNotFoundException::new);
            String etag = etag(id, version);
            if (etag.equals(ifNoneMatch)) {
                return ResponseEntity.status(HttpStatus.NOT_MODIFIED).eTag(etag).cacheControl(CACHE).build();
            }
        }
        LessonAudioFile file = service.getFile(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .eTag(etag(id, file.version()))
                .cacheControl(CACHE)
                .header(HttpHeaders.ACCEPT_RANGES, "bytes")
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CONTENT_DISPOSITION, "inline")
                .body(new ByteArrayResource(file.data()));
    }

    private static String etag(UUID id, int version) {
        return "\"" + id + "-" + version + "\"";
    }
}

package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.ActivityImportRequest;
import com.kuky.backend.lessons.service.ActivityImportInstructions;
import com.kuky.backend.lessons.service.ActivityImportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/**
 * Spec 090: import one activity from a pasted JSON document. Teacher-only: everything under
 * {@code /api/v1/admin/**} requires ADMIN (see SecurityConfig).
 */
@RestController
@RequestMapping("/api/v1/admin")
public class ActivityImportAdminController {

    private final ActivityImportService service;
    private final ActivityImportInstructions instructions;

    public ActivityImportAdminController(ActivityImportService service, ActivityImportInstructions instructions) {
        this.service = service;
        this.instructions = instructions;
    }

    /** {@code ?dryRun=true}: 200 with the problems (none = importable); otherwise 201 with the page's blocks. */
    @PostMapping("/lesson-pages/{pageId}/activity-import")
    public ResponseEntity<?> importActivity(@PathVariable UUID pageId,
                                            @RequestParam(defaultValue = "false") boolean dryRun,
                                            @Valid @RequestBody ActivityImportRequest req) {
        if (dryRun) {
            return ResponseEntity.ok(service.check(pageId, req.text()));
        }
        return ResponseEntity.status(HttpStatus.CREATED).body(service.importActivity(pageId, req.text()));
    }

    /** The text the teacher gives Claude: the format, its limits (from the real constants) and examples. */
    @GetMapping(value = "/activity-import/instructions", produces = "text/plain;charset=UTF-8")
    public String instructions() {
        return instructions.text();
    }
}

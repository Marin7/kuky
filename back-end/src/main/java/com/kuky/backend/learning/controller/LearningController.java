package com.kuky.backend.learning.controller;

import com.kuky.backend.learning.dto.ExerciseResponse;
import com.kuky.backend.learning.dto.HomeworkItemResponse;
import com.kuky.backend.learning.dto.LearningResponse;
import com.kuky.backend.learning.dto.SubmitExerciseRequest;
import com.kuky.backend.learning.dto.SubmitHomeworkRequest;
import com.kuky.backend.learning.service.ExerciseGradingService;
import com.kuky.backend.learning.service.HomeworkSubmissionService;
import com.kuky.backend.learning.service.LearningService;
import com.kuky.backend.notification.dto.SeenResponse;
import com.kuky.backend.presentations.model.PresentationFile;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/learning")
public class LearningController {

    private final LearningService learningService;
    private final HomeworkSubmissionService submissionService;
    private final ExerciseGradingService gradingService;

    public LearningController(LearningService learningService,
                             HomeworkSubmissionService submissionService,
                             ExerciseGradingService gradingService) {
        this.learningService = learningService;
        this.submissionService = submissionService;
        this.gradingService = gradingService;
    }

    @GetMapping
    public ResponseEntity<LearningResponse> getOverview(@AuthenticationPrincipal String email) {
        return ResponseEntity.ok(learningService.getOverview(email));
    }

    @PostMapping("/homework/{assignmentId}/seen")
    public ResponseEntity<SeenResponse> markHomeworkSeen(
            @AuthenticationPrincipal String email,
            @PathVariable UUID assignmentId) {
        return ResponseEntity.ok(learningService.markHomeworkSeen(email, assignmentId));
    }

    @GetMapping("/presentations/{id}/files/{fileId}")
    public ResponseEntity<byte[]> downloadPresentation(
            @AuthenticationPrincipal String email,
            @PathVariable UUID id,
            @PathVariable UUID fileId) {
        PresentationFile f = learningService.getPresentationFile(email, id, fileId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(f.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment()
                                .filename(f.displayName(), StandardCharsets.UTF_8)
                                .build().toString())
                .body(f.data());
    }

    @PutMapping("/homework/{assignmentId}")
    public ResponseEntity<HomeworkItemResponse> submitHomework(
            @AuthenticationPrincipal String email,
            @PathVariable UUID assignmentId,
            @Valid @RequestBody(required = false) SubmitHomeworkRequest request) {
        var response = request == null ? null : request.response();
        var answers = request == null ? null : request.answers();
        var contentRevisedAt = request == null ? null : request.contentRevisedAt();
        return ResponseEntity.ok(submissionService.submit(email, assignmentId, response, answers, contentRevisedAt));
    }

    @GetMapping("/homework/{assignmentId}")
    public ResponseEntity<ExerciseResponse> getExercise(
            @AuthenticationPrincipal String email,
            @PathVariable UUID assignmentId) {
        return ResponseEntity.ok(gradingService.getExercise(email, assignmentId));
    }

    @PutMapping("/homework/{assignmentId}/answers")
    public ResponseEntity<HomeworkItemResponse> submitHomeworkAnswers(
            @AuthenticationPrincipal String email,
            @PathVariable UUID assignmentId,
            @RequestBody(required = false) SubmitExerciseRequest request) {
        return ResponseEntity.ok(submissionService.submitAnswers(email, assignmentId, request));
    }
}

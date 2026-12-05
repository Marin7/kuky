package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.LessonViewResponse;
import com.kuky.backend.lessons.service.LessonPageService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Public (no authentication): a lesson with all of its pages. */
@RestController
@RequestMapping("/api/v1/lessons")
public class LessonViewController {

    private final LessonPageService service;

    public LessonViewController(LessonPageService service) {
        this.service = service;
    }

    @GetMapping("/{lessonId}")
    public LessonViewResponse get(@PathVariable UUID lessonId) {
        return service.getLessonView(lessonId);
    }
}

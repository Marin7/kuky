package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.CheckAnswerRequest;
import com.kuky.backend.lessons.dto.CheckAnswerResponse;
import com.kuky.backend.lessons.dto.RevealAnswerRequest;
import com.kuky.backend.lessons.dto.RevealAnswerResponse;
import com.kuky.backend.lessons.service.PageBlockService;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Public (no authentication), read-only: checks a visitor's answer to an activity, or reveals it. */
@RestController
@RequestMapping("/api/v1/lesson-page-blocks")
public class LessonBlockCheckController {

    private final PageBlockService service;

    public LessonBlockCheckController(PageBlockService service) {
        this.service = service;
    }

    @PostMapping("/{blockId}/check")
    public CheckAnswerResponse check(@PathVariable UUID blockId,
                                     @RequestBody CheckAnswerRequest request) {
        return service.check(blockId, request.answerId(), request.buttonId(), request.answer(), request.placements(), request.answers(),
                request.pairs(), request.order(), request.assignments(), request.selected(), request.step(), request.option());
    }

    /** Spec 070: the solution of an activity (the "3 wrong tries" gate lives in the page). Only a chat sends a body. */
    @PostMapping("/{blockId}/reveal")
    public RevealAnswerResponse reveal(@PathVariable UUID blockId,
                                       @RequestBody(required = false) RevealAnswerRequest request) {
        return service.reveal(blockId, request == null ? null : request.step());
    }
}

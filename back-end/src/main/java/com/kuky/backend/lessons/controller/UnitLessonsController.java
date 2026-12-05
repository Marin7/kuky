package com.kuky.backend.lessons.controller;

import com.kuky.backend.lessons.dto.UnitLessonsResponse;
import com.kuky.backend.lessons.service.LessonService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

/** Public (no authentication): the lessons page of one unit. */
@RestController
@RequestMapping("/api/v1/units")
public class UnitLessonsController {

    private final LessonService service;

    public UnitLessonsController(LessonService service) {
        this.service = service;
    }

    @GetMapping("/{unitId}/lessons")
    public UnitLessonsResponse get(@PathVariable UUID unitId) {
        return service.getUnitLessons(unitId);
    }
}

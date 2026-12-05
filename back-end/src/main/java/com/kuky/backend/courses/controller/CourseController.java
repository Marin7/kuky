package com.kuky.backend.courses.controller;

import com.kuky.backend.courses.dto.CourseDetailResponse;
import com.kuky.backend.courses.dto.CourseResponse;
import com.kuky.backend.courses.service.CourseService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Public (unauthenticated), read-only — see SecurityConfig. */
@RestController
@RequestMapping("/api/v1/courses")
public class CourseController {

    private final CourseService courseService;

    public CourseController(CourseService courseService) {
        this.courseService = courseService;
    }

    @GetMapping
    public List<CourseResponse> list() {
        return courseService.listCourses();
    }

    @GetMapping("/{id}")
    public CourseDetailResponse get(@PathVariable String id) {
        return courseService.getCourse(id);
    }
}

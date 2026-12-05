package com.kuky.backend.courses.service;

import com.kuky.backend.courses.dto.CourseDetailResponse;
import com.kuky.backend.courses.dto.CourseResponse;
import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.model.Course;
import com.kuky.backend.courses.repository.CourseRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/** Read-only: the course set is fixed (see V35__courses.sql). */
@Service
public class CourseService {

    private final CourseRepository courseRepository;

    public CourseService(CourseRepository courseRepository) {
        this.courseRepository = courseRepository;
    }

    public List<CourseResponse> listCourses() {
        return courseRepository.findAllOrdered().stream()
                .map(c -> new CourseResponse(c.id(), c.name()))
                .toList();
    }

    public CourseDetailResponse getCourse(String id) {
        Course c = courseRepository.findById(id).orElseThrow(CourseNotFoundException::new);
        return new CourseDetailResponse(c.id(), c.name(), List.of());
    }
}

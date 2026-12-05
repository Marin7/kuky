package com.kuky.backend.courses.service;

import com.kuky.backend.courses.dto.CourseDetailResponse;
import com.kuky.backend.courses.dto.CourseResponse;
import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.model.Course;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.units.dto.UnitResponse;
import com.kuky.backend.units.repository.UnitRepository;
import org.springframework.stereotype.Service;

import java.util.List;

/** Read-only: the course set is fixed (see V35__courses.sql); units are managed by UnitService. */
@Service
public class CourseService {

    private final CourseRepository courseRepository;
    private final UnitRepository unitRepository;

    public CourseService(CourseRepository courseRepository, UnitRepository unitRepository) {
        this.courseRepository = courseRepository;
        this.unitRepository = unitRepository;
    }

    public List<CourseResponse> listCourses() {
        return courseRepository.findAllOrdered().stream()
                .map(c -> new CourseResponse(c.id(), c.name()))
                .toList();
    }

    public CourseDetailResponse getCourse(String id) {
        Course c = courseRepository.findById(id).orElseThrow(CourseNotFoundException::new);
        List<UnitResponse> units = unitRepository.findByCourse(c.id()).stream()
                .map(u -> new UnitResponse(u.id(), u.title(), u.description()))
                .toList();
        return new CourseDetailResponse(c.id(), c.name(), units);
    }
}

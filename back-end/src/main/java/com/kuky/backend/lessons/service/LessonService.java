package com.kuky.backend.lessons.service;

import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.model.Course;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.lessons.dto.CreateLessonRequest;
import com.kuky.backend.lessons.dto.LessonAdminResponse;
import com.kuky.backend.lessons.dto.LessonResponse;
import com.kuky.backend.lessons.dto.UnitLessonsResponse;
import com.kuky.backend.lessons.dto.UpdateLessonRequest;
import com.kuky.backend.lessons.exception.DuplicateLessonTitleException;
import com.kuky.backend.lessons.exception.LessonNotFoundException;
import com.kuky.backend.lessons.model.Lesson;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.units.exception.UnitNotFoundException;
import com.kuky.backend.units.model.Unit;
import com.kuky.backend.units.repository.UnitRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;

/**
 * Lesson management plus the public unit page. Every mutation runs in one transaction that first
 * locks the affected unit row(s), so concurrent edits cannot produce duplicate or gapped positions.
 */
@Service
@Transactional
public class LessonService {

    private final LessonRepository lessons;
    private final UnitRepository units;
    private final CourseRepository courses;
    private final LessonPageRepository pages;

    public LessonService(LessonRepository lessons, UnitRepository units, CourseRepository courses,
                         LessonPageRepository pages) {
        this.lessons = lessons;
        this.units = units;
        this.courses = courses;
        this.pages = pages;
    }

    @Transactional(readOnly = true)
    public List<LessonAdminResponse> listAll() {
        return lessons.findAll().stream().map(LessonService::toAdmin).toList();
    }

    @Transactional(readOnly = true)
    public UnitLessonsResponse getUnitLessons(UUID unitId) {
        Unit unit = units.findById(unitId).orElseThrow(UnitNotFoundException::new);
        Course course = courses.findById(unit.courseId()).orElseThrow(CourseNotFoundException::new);
        return new UnitLessonsResponse(
                new UnitLessonsResponse.UnitInfo(unit.id(), unit.title(), unit.description(),
                        course.id(), course.name()),
                lessons.findByUnit(unitId).stream()
                        .map(l -> new LessonResponse(l.id(), l.title(), l.description(), l.kind()))
                        .toList());
    }

    public LessonAdminResponse create(UUID unitId, CreateLessonRequest req) {
        requireUnit(unitId);
        units.lockUnit(unitId);
        String title = req.title().trim();
        String description = req.description().trim();
        if (lessons.existsTitleInUnit(unitId, title, null)) {
            throw new DuplicateLessonTitleException();
        }
        LessonKind kind = LessonKind.parse(req.kind());
        try {
            Lesson lesson = lessons.insert(unitId, title, description, kind, lessons.countByUnit(unitId));
            if (kind == LessonKind.THEORY) {
                // A theory lesson is exactly one page, there from the start.
                pages.insert(lesson.id(), title, "", 0);
            }
            return toAdmin(lesson);
        } catch (DuplicateKeyException e) {
            throw new DuplicateLessonTitleException();
        }
    }

    public LessonAdminResponse update(UUID id, UpdateLessonRequest req) {
        Lesson lesson = lockAndReload(id);
        String title = req.title().trim();
        String description = req.description().trim();
        if (lessons.existsTitleInUnit(lesson.unitId(), title, id)) {
            throw new DuplicateLessonTitleException();
        }
        try {
            lessons.updateText(id, title, description);
        } catch (DuplicateKeyException e) {
            throw new DuplicateLessonTitleException();
        }
        return toAdmin(lessons.findById(id).orElseThrow(LessonNotFoundException::new));
    }

    public List<LessonAdminResponse> reorder(UUID unitId, List<UUID> orderedIds) {
        requireUnit(unitId);
        units.lockUnit(unitId);
        List<Lesson> current = lessons.findByUnit(unitId);
        var expected = new HashSet<>(current.stream().map(Lesson::id).toList());
        if (orderedIds.size() != expected.size() || !expected.equals(new HashSet<>(orderedIds))) {
            throw new IllegalArgumentException(
                    "La lista debe contener exactamente las lecciones de esta unidad.");
        }
        for (int i = 0; i < orderedIds.size(); i++) {
            lessons.setOrder(orderedIds.get(i), i);
        }
        return lessons.findByUnit(unitId).stream().map(LessonService::toAdmin).toList();
    }

    public LessonAdminResponse moveToUnit(UUID id, UUID targetUnitId) {
        Lesson lesson = lessons.findById(id).orElseThrow(LessonNotFoundException::new);
        requireUnit(targetUnitId);
        UUID sourceUnitId = lesson.unitId();
        if (sourceUnitId.equals(targetUnitId)) {
            return toAdmin(lesson);
        }
        // Fixed lock order avoids deadlocks between two opposite moves.
        if (sourceUnitId.compareTo(targetUnitId) < 0) {
            units.lockUnit(sourceUnitId);
            units.lockUnit(targetUnitId);
        } else {
            units.lockUnit(targetUnitId);
            units.lockUnit(sourceUnitId);
        }
        lesson = lessons.findById(id).orElseThrow(LessonNotFoundException::new);
        if (lessons.existsTitleInUnit(targetUnitId, lesson.title(), id)) {
            throw new DuplicateLessonTitleException();
        }
        try {
            lessons.setUnitAndOrder(id, targetUnitId, lessons.countByUnit(targetUnitId));
        } catch (DuplicateKeyException e) {
            throw new DuplicateLessonTitleException();
        }
        compact(sourceUnitId);
        return toAdmin(lessons.findById(id).orElseThrow(LessonNotFoundException::new));
    }

    public void delete(UUID id) {
        Lesson lesson = lockAndReload(id);
        lessons.deleteById(id);
        compact(lesson.unitId());
    }

    /** Finds the lesson, locks its unit, then re-reads it so decisions use locked state. */
    private Lesson lockAndReload(UUID id) {
        Lesson lesson = lessons.findById(id).orElseThrow(LessonNotFoundException::new);
        units.lockUnit(lesson.unitId());
        return lessons.findById(id).orElseThrow(LessonNotFoundException::new);
    }

    /** Rewrites positions as 0..n-1 in current order. */
    private void compact(UUID unitId) {
        List<Lesson> list = lessons.findByUnit(unitId);
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i).displayOrder() != i) {
                lessons.setOrder(list.get(i).id(), i);
            }
        }
    }

    private void requireUnit(UUID unitId) {
        units.findById(unitId).orElseThrow(UnitNotFoundException::new);
    }

    private static LessonAdminResponse toAdmin(Lesson l) {
        return new LessonAdminResponse(l.id(), l.unitId(), l.title(), l.description(),
                l.kind(), l.displayOrder(), l.createdAt(), l.updatedAt());
    }
}

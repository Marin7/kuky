package com.kuky.backend.units.service;

import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.units.dto.CreateUnitRequest;
import com.kuky.backend.units.dto.UnitAdminResponse;
import com.kuky.backend.units.dto.UpdateUnitRequest;
import com.kuky.backend.units.exception.DuplicateUnitTitleException;
import com.kuky.backend.units.exception.UnitHasLessonsException;
import com.kuky.backend.units.exception.UnitNotFoundException;
import com.kuky.backend.units.model.Unit;
import com.kuky.backend.units.repository.UnitRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;

/**
 * Teacher-side unit management. Every mutation runs in one transaction that first locks the
 * affected course row(s), so concurrent edits cannot produce duplicate or gapped positions.
 */
@Service
@Transactional
public class UnitService {

    private final UnitRepository units;
    private final CourseRepository courses;

    public UnitService(UnitRepository units, CourseRepository courses) {
        this.units = units;
        this.courses = courses;
    }

    @Transactional(readOnly = true)
    public List<UnitAdminResponse> listForCourse(String courseId) {
        requireCourse(courseId);
        return units.findByCourse(courseId).stream().map(UnitService::toAdmin).toList();
    }

    public UnitAdminResponse create(String courseId, CreateUnitRequest req) {
        requireCourse(courseId);
        units.lockCourse(courseId);
        String title = req.title().trim();
        String description = req.description().trim();
        if (units.existsTitleInCourse(courseId, title, null)) {
            throw new DuplicateUnitTitleException();
        }
        try {
            return toAdmin(units.insert(courseId, title, description, units.countByCourse(courseId)));
        } catch (DuplicateKeyException e) {
            throw new DuplicateUnitTitleException();
        }
    }

    public UnitAdminResponse update(UUID id, UpdateUnitRequest req) {
        Unit unit = lockAndReload(id);
        String title = req.title().trim();
        String description = req.description().trim();
        if (units.existsTitleInCourse(unit.courseId(), title, id)) {
            throw new DuplicateUnitTitleException();
        }
        try {
            units.updateText(id, title, description);
        } catch (DuplicateKeyException e) {
            throw new DuplicateUnitTitleException();
        }
        return toAdmin(units.findById(id).orElseThrow(UnitNotFoundException::new));
    }

    public List<UnitAdminResponse> reorder(String courseId, List<UUID> orderedIds) {
        requireCourse(courseId);
        units.lockCourse(courseId);
        List<Unit> current = units.findByCourse(courseId);
        var expected = new HashSet<>(current.stream().map(Unit::id).toList());
        if (orderedIds.size() != expected.size() || !expected.equals(new HashSet<>(orderedIds))) {
            throw new IllegalArgumentException(
                    "La lista debe contener exactamente las unidades de este curso.");
        }
        for (int i = 0; i < orderedIds.size(); i++) {
            units.setOrder(orderedIds.get(i), i);
        }
        return units.findByCourse(courseId).stream().map(UnitService::toAdmin).toList();
    }

    public UnitAdminResponse moveToCourse(UUID id, String targetCourseId) {
        Unit unit = units.findById(id).orElseThrow(UnitNotFoundException::new);
        requireCourse(targetCourseId);
        String sourceCourseId = unit.courseId();
        if (sourceCourseId.equals(targetCourseId)) {
            return toAdmin(unit);
        }
        // Fixed lock order avoids deadlocks between two opposite moves.
        if (sourceCourseId.compareTo(targetCourseId) < 0) {
            units.lockCourse(sourceCourseId);
            units.lockCourse(targetCourseId);
        } else {
            units.lockCourse(targetCourseId);
            units.lockCourse(sourceCourseId);
        }
        unit = units.findById(id).orElseThrow(UnitNotFoundException::new);
        if (units.existsTitleInCourse(targetCourseId, unit.title(), id)) {
            throw new DuplicateUnitTitleException();
        }
        try {
            units.setCourseAndOrder(id, targetCourseId, units.countByCourse(targetCourseId));
        } catch (DuplicateKeyException e) {
            throw new DuplicateUnitTitleException();
        }
        compact(sourceCourseId);
        return toAdmin(units.findById(id).orElseThrow(UnitNotFoundException::new));
    }

    public void delete(UUID id) {
        Unit unit = lockAndReload(id);
        units.lockUnit(id);
        try {
            units.deleteById(id);
        } catch (DataIntegrityViolationException e) {
            // lessons.unit_id is ON DELETE RESTRICT: the unit still has lessons.
            throw new UnitHasLessonsException();
        }
        compact(unit.courseId());
    }

    /** Finds the unit, locks its course, then re-reads it so decisions use locked state. */
    private Unit lockAndReload(UUID id) {
        Unit unit = units.findById(id).orElseThrow(UnitNotFoundException::new);
        units.lockCourse(unit.courseId());
        return units.findById(id).orElseThrow(UnitNotFoundException::new);
    }

    /** Rewrites positions as 0..n-1 in current order. */
    private void compact(String courseId) {
        List<Unit> list = units.findByCourse(courseId);
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i).displayOrder() != i) {
                units.setOrder(list.get(i).id(), i);
            }
        }
    }

    private void requireCourse(String courseId) {
        courses.findById(courseId).orElseThrow(CourseNotFoundException::new);
    }

    private static UnitAdminResponse toAdmin(Unit u) {
        return new UnitAdminResponse(u.id(), u.courseId(), u.title(), u.description(),
                u.displayOrder(), u.createdAt(), u.updatedAt());
    }
}

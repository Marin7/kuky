package com.kuky.backend.progress.service;

import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.lessons.model.LessonPage;
import com.kuky.backend.lessons.exception.LessonNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.progress.dto.CourseProgressResponse;
import com.kuky.backend.progress.dto.LessonProgressResponse;
import com.kuky.backend.progress.dto.PageCompletionResponse;
import com.kuky.backend.progress.dto.UnitProgressResponse;
import com.kuky.backend.progress.repository.ProgressRepository;
import com.kuky.backend.units.exception.UnitNotFoundException;
import com.kuky.backend.units.repository.UnitRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.UUID;

/**
 * Course progress of the signed-in account (spec 078). The account always comes from the
 * authenticated principal's email; nothing here takes a user id from a client. The server does not
 * verify that a page's activities were completed — activity state is client-only by design
 * (research R6), so a caller can only ever affect their own progress.
 */
@Service
public class ProgressService {

    private final ProgressRepository progress;
    private final CourseRepository courses;
    private final UnitRepository units;
    private final LessonRepository lessons;
    private final LessonPageRepository pages;

    public ProgressService(ProgressRepository progress, CourseRepository courses, UnitRepository units,
                           LessonRepository lessons, LessonPageRepository pages) {
        this.progress = progress;
        this.courses = courses;
        this.units = units;
        this.lessons = lessons;
        this.pages = pages;
    }

    @Transactional
    public PageCompletionResponse markCompleted(String email, String rawPageId) {
        UUID pageId = parse(rawPageId);
        if (pageId == null || pages.findById(pageId).filter(LessonPage::isPublished).isEmpty()) {
            // Spec 079: a page never published does not exist for learners.
            throw new LessonPageNotFoundException();
        }
        return new PageCompletionResponse(pageId, progress.markCompleted(userId(email), pageId));
    }

    @Transactional(readOnly = true)
    public CourseProgressResponse course(String email, String courseId) {
        if (courseId == null || courses.findById(courseId).isEmpty()) throw new CourseNotFoundException();
        List<CourseProgressResponse.UnitProgress> list = progress.countByUnit(userId(email), courseId).stream()
                .map(c -> new CourseProgressResponse.UnitProgress(c.id(), c.completed(), c.total()))
                .toList();
        return new CourseProgressResponse(courseId,
                list.stream().mapToInt(CourseProgressResponse.UnitProgress::completedPages).sum(),
                list.stream().mapToInt(CourseProgressResponse.UnitProgress::totalPages).sum(),
                list);
    }

    @Transactional(readOnly = true)
    public UnitProgressResponse unit(String email, String rawUnitId) {
        UUID unitId = parse(rawUnitId);
        if (unitId == null || units.findById(unitId).isEmpty()) throw new UnitNotFoundException();
        List<UnitProgressResponse.LessonProgress> list = progress.countByLesson(userId(email), unitId).stream()
                .map(c -> new UnitProgressResponse.LessonProgress(c.id(), c.completed(), c.total()))
                .toList();
        return new UnitProgressResponse(unitId,
                list.stream().mapToInt(UnitProgressResponse.LessonProgress::completedPages).sum(),
                list.stream().mapToInt(UnitProgressResponse.LessonProgress::totalPages).sum(),
                list);
    }

    @Transactional(readOnly = true)
    public LessonProgressResponse lesson(String email, String rawLessonId) {
        UUID lessonId = parse(rawLessonId);
        if (lessonId == null || lessons.findById(lessonId).isEmpty()) throw new LessonNotFoundException();
        return new LessonProgressResponse(lessonId, progress.completedPageIds(userId(email), lessonId));
    }

    /** The authenticated account; gone only if it was deleted while its cookie is still valid. */
    private UUID userId(String email) {
        return progress.findUserId(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
    }

    private static UUID parse(String raw) {
        try {
            return raw == null ? null : UUID.fromString(raw);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}

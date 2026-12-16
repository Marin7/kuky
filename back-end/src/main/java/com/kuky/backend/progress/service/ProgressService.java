package com.kuky.backend.progress.service;

import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.lessons.model.LessonPage;
import com.kuky.backend.lessons.exception.LessonNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.progress.dto.BulkCompletionResponse;
import com.kuky.backend.progress.dto.CourseOutlineResponse;
import com.kuky.backend.progress.dto.PublicCourseOutlineResponse;
import com.kuky.backend.progress.dto.CourseOutlineResponse.LessonOutline;
import com.kuky.backend.progress.dto.CourseOutlineResponse.PageOutline;
import com.kuky.backend.progress.dto.CourseOutlineResponse.UnitOutline;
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

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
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

    /**
     * Spec 096: adds the pages a visitor completed in this browser to the account. Idempotent and
     * insert-only; malformed, unknown and unpublished ids are skipped silently.
     */
    @Transactional
    public BulkCompletionResponse markCompletedBulk(String email, List<String> rawIds) {
        Set<UUID> ids = new LinkedHashSet<>();
        for (String raw : rawIds) {
            UUID id = parse(raw);
            if (id != null) ids.add(id);
        }
        return new BulkCompletionResponse(progress.markCompletedBulk(userId(email), ids));
    }

    /** Spec 096: the course's published structure for everyone, with no completion data. */
    @Transactional(readOnly = true)
    public PublicCourseOutlineResponse publicCourseOutline(String courseId) {
        var course = (courseId == null ? null : courses.findById(courseId).orElse(null));
        if (course == null) throw new CourseNotFoundException();
        // Rows arrive in reading order, so insertion-ordered maps keep units and lessons in order.
        Map<UUID, Map<UUID, List<ProgressRepository.PublishedOutlineRow>>> byUnit = new LinkedHashMap<>();
        for (ProgressRepository.PublishedOutlineRow row : progress.publishedOutline(courseId)) {
            byUnit.computeIfAbsent(row.unitId(), k -> new LinkedHashMap<>())
                    .computeIfAbsent(row.lessonId(), k -> new ArrayList<>()).add(row);
        }
        List<PublicCourseOutlineResponse.UnitOutline> unitList = new ArrayList<>();
        byUnit.forEach((unitId, lessonRows) -> {
            List<PublicCourseOutlineResponse.LessonOutline> lessonList = new ArrayList<>();
            String unitTitle = null;
            for (List<ProgressRepository.PublishedOutlineRow> rows : lessonRows.values()) {
                ProgressRepository.PublishedOutlineRow first = rows.get(0);
                unitTitle = first.unitTitle();
                lessonList.add(new PublicCourseOutlineResponse.LessonOutline(first.lessonId(), first.lessonTitle(),
                        first.lessonKind(), rows.stream()
                                .map(r -> new PublicCourseOutlineResponse.PageOutline(r.pageId(), r.pageTitle()))
                                .toList()));
            }
            unitList.add(new PublicCourseOutlineResponse.UnitOutline(unitId, unitTitle, lessonList));
        });
        return new PublicCourseOutlineResponse(courseId, course.name(), unitList);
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

    /**
     * The whole course in reading order with this account's completed pages. Units and lessons
     * without published pages are left out: there is nothing in them to visit.
     */
    @Transactional(readOnly = true)
    public CourseOutlineResponse courseOutline(String email, String courseId) {
        var course = (courseId == null ? null : courses.findById(courseId).orElse(null));
        if (course == null) throw new CourseNotFoundException();
        // Rows arrive in reading order, so insertion-ordered maps keep units and lessons in order.
        Map<UUID, Map<UUID, List<ProgressRepository.OutlineRow>>> byUnit = new LinkedHashMap<>();
        for (ProgressRepository.OutlineRow row : progress.courseOutline(userId(email), courseId)) {
            byUnit.computeIfAbsent(row.unitId(), k -> new LinkedHashMap<>())
                    .computeIfAbsent(row.lessonId(), k -> new ArrayList<>()).add(row);
        }
        List<UnitOutline> unitList = new ArrayList<>();
        byUnit.forEach((unitId, lessonRows) -> {
            List<LessonOutline> lessonList = new ArrayList<>();
            String unitTitle = null;
            for (List<ProgressRepository.OutlineRow> rows : lessonRows.values()) {
                ProgressRepository.OutlineRow first = rows.get(0);
                unitTitle = first.unitTitle();
                List<PageOutline> pageList = rows.stream()
                        .map(r -> new PageOutline(r.pageId(), r.pageTitle(), r.completed()))
                        .toList();
                int done = (int) pageList.stream().filter(PageOutline::completed).count();
                lessonList.add(new LessonOutline(first.lessonId(), first.lessonTitle(), first.lessonKind(),
                        done, pageList.size(), pageList));
            }
            unitList.add(new UnitOutline(unitId, unitTitle,
                    lessonList.stream().mapToInt(LessonOutline::completedPages).sum(),
                    lessonList.stream().mapToInt(LessonOutline::totalPages).sum(),
                    lessonList));
        });
        return new CourseOutlineResponse(courseId, course.name(),
                unitList.stream().mapToInt(UnitOutline::completedPages).sum(),
                unitList.stream().mapToInt(UnitOutline::totalPages).sum(),
                unitList);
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

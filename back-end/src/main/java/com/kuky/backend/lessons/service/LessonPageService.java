package com.kuky.backend.lessons.service;

import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.model.Course;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.lessons.dto.LessonPageAdminResponse;
import com.kuky.backend.lessons.dto.LessonPageRequest;
import com.kuky.backend.lessons.dto.LessonPageResponse;
import com.kuky.backend.lessons.dto.LessonViewResponse;
import com.kuky.backend.lessons.dto.PageBlockResponse;
import com.kuky.backend.lessons.dto.LessonPagePreviewResponse;
import com.kuky.backend.lessons.dto.UpdatePresentationRequest;
import com.kuky.backend.lessons.dto.UpdateVocabularyRequest;
import com.kuky.backend.lessons.model.VocabularyWord;
import com.kuky.backend.lessons.exception.LessonPageNotPublishedException;
import com.kuky.backend.lessons.repository.BlockSet;
import com.kuky.backend.lessons.repository.PageBlockRepository;
import com.kuky.backend.lessons.exception.LessonNotFoundException;
import com.kuky.backend.lessons.exception.TheoryLessonPageException;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.exception.LessonPageLimitException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.model.Lesson;
import com.kuky.backend.lessons.model.LessonPage;
import com.kuky.backend.lessons.model.PagePresentation;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.units.exception.UnitNotFoundException;
import com.kuky.backend.units.model.Unit;
import com.kuky.backend.units.repository.UnitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Lesson pages: the public lesson view and the teacher's create/edit/delete/publish/discard. Every
 * mutation runs in one transaction that first locks the lesson row, so the 50-page limit and the
 * contiguous positions hold under concurrent requests. The teacher edits the DRAFT; visitors only
 * ever get the published version (spec 079).
 */
@Service
@Transactional
public class LessonPageService {

    static final int MAX_PAGES = 50;

    private final LessonPageRepository pages;
    private final LessonRepository lessons;
    private final UnitRepository units;
    private final CourseRepository courses;
    private final PageBlockRepository blocks;

    public LessonPageService(LessonPageRepository pages, LessonRepository lessons,
                             UnitRepository units, CourseRepository courses,
                             PageBlockRepository blocks) {
        this.blocks = blocks;
        this.pages = pages;
        this.lessons = lessons;
        this.units = units;
        this.courses = courses;
    }

    /**
     * The public lesson: only pages published at least once, with their PUBLISHED title, description
     * and blocks (spec 079) — drafts never reach visitors.
     */
    @Transactional(readOnly = true)
    public LessonViewResponse getLessonView(UUID lessonId) {
        Lesson lesson = lessons.findById(lessonId).orElseThrow(LessonNotFoundException::new);
        Unit unit = units.findById(lesson.unitId()).orElseThrow(UnitNotFoundException::new);
        Course course = courses.findById(unit.courseId()).orElseThrow(CourseNotFoundException::new);
        Map<UUID, List<PageBlockResponse>> blocksByPage = PublicPageAssembler.blocksByPage(
                blocks.findByLesson(lessonId, BlockSet.PUBLISHED), false);
        return new LessonViewResponse(
                new LessonViewResponse.LessonInfo(lesson.id(), lesson.title(), lesson.description(), lesson.kind(),
                        unit.id(), unit.title(), course.id(), course.name(),
                        lessons.findNextNonEmptyLessonId(unit.id(), lesson.displayOrder()).orElse(null)),
                pages.findPublishedByLesson(lessonId).stream()
                        .map(p -> new LessonPageResponse(p.id(), p.publishedTitle(), p.publishedDescription(),
                                blocksByPage.getOrDefault(p.id(), List.of()), p.publishedVocabulary(),
                                p.publishedPresentation()))
                        .toList());
    }

    /**
     * Teacher-only "Vista previa" (spec 079): the page's saved DRAFT in the public page shape, with full
     * content so activities can be tried locally. Records nothing.
     */
    @Transactional(readOnly = true)
    public LessonPagePreviewResponse preview(UUID id) {
        LessonPage page = pages.findById(id).orElseThrow(LessonPageNotFoundException::new);
        Lesson lesson = lessons.findById(page.lessonId()).orElseThrow(LessonNotFoundException::new);
        List<PageBlockResponse> pageBlocks = PublicPageAssembler.blocksByPage(
                blocks.findByPage(id, BlockSet.DRAFT), true).getOrDefault(id, List.of());
        return new LessonPagePreviewResponse(page.id(), page.title(), page.description(), lesson.id(),
                lesson.title(), pageBlocks, page.vocabulary(), page.presentation());
    }

    /**
     * Makes the saved draft the version visitors see (spec 079): title, description and every block,
     * ids kept, all in one transaction. Locks the lesson and then the page, so it serialises with page
     * and block edits. Idempotent for a page without changes.
     */
    public LessonPageAdminResponse publish(UUID id) {
        lockAndReload(id);
        pages.lockPage(id);
        blocks.copyDraftToPublished(id);
        pages.publishText(id);
        return toAdmin(pages.findById(id).orElseThrow(LessonPageNotFoundException::new));
    }

    /** Resets the draft to an exact copy of the published version (spec 079); refused if never published. */
    public LessonPageAdminResponse discard(UUID id) {
        LessonPage page = lockAndReload(id);
        pages.lockPage(id);
        if (!page.isPublished()) {
            throw new LessonPageNotPublishedException();
        }
        blocks.copyPublishedToDraft(id);
        pages.restoreText(id);
        return toAdmin(pages.findById(id).orElseThrow(LessonPageNotFoundException::new));
    }

    @Transactional(readOnly = true)
    public LessonPageAdminResponse getAdmin(UUID id) {
        return toAdmin(pages.findById(id).orElseThrow(LessonPageNotFoundException::new));
    }

    @Transactional(readOnly = true)
    public List<LessonPageAdminResponse> listAdmin(UUID lessonId) {
        lessons.findById(lessonId).orElseThrow(LessonNotFoundException::new);
        return pages.findByLesson(lessonId).stream().map(this::toAdmin).toList();
    }

    public LessonPageAdminResponse create(UUID lessonId, LessonPageRequest req) {
        lessons.findById(lessonId).orElseThrow(LessonNotFoundException::new);
        lessons.lockLesson(lessonId);
        requireRegular(lessonId);
        int count = pages.countByLesson(lessonId);
        if (count >= MAX_PAGES) {
            throw new LessonPageLimitException();
        }
        return toAdmin(pages.insert(lessonId, req.title().trim(), description(req), count));
    }

    /** Takes the lesson's complete page-id list in the new order; any mismatch is a 422. */
    public List<LessonPageAdminResponse> reorder(UUID lessonId, List<UUID> orderedIds) {
        lessons.findById(lessonId).orElseThrow(LessonNotFoundException::new);
        lessons.lockLesson(lessonId);
        List<LessonPage> current = pages.findByLesson(lessonId);
        var expected = new HashSet<>(current.stream().map(LessonPage::id).toList());
        if (orderedIds.size() != expected.size() || !expected.equals(new HashSet<>(orderedIds))) {
            throw new IllegalArgumentException(
                    "La lista debe contener exactamente las páginas de esta lección.");
        }
        for (int i = 0; i < orderedIds.size(); i++) {
            pages.setOrder(orderedIds.get(i), i);
        }
        return pages.findByLesson(lessonId).stream().map(this::toAdmin).toList();
    }

    public LessonPageAdminResponse update(UUID id, LessonPageRequest req) {
        LessonPage page = lockAndReload(id);
        pages.updateText(id, req.title().trim(), description(req));
        pages.markDraftChanged(id);
        return toAdmin(pages.findById(page.id()).orElseThrow(LessonPageNotFoundException::new));
    }

    /**
     * Replaces the page's DRAFT vocabulary list (spec 084). The page row is locked so concurrent saves
     * serialise (last write wins). The page is marked as having unpublished changes only when the
     * normalized list actually differs from the stored draft, so re-saving an unchanged word keeps a
     * published page "Publicada".
     */
    public LessonPageAdminResponse updateVocabulary(UUID id, UpdateVocabularyRequest req) {
        pages.findById(id).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(id);
        LessonPage page = pages.findById(id).orElseThrow(LessonPageNotFoundException::new);
        List<VocabularyWord> words = Vocabulary.normalize(req.words());
        if (!words.equals(page.vocabulary())) {
            pages.updateVocabulary(id, words);
            pages.markDraftChanged(id);
        }
        return toAdmin(pages.findById(id).orElseThrow(LessonPageNotFoundException::new));
    }

    /**
     * Sets the page's DRAFT presentation (spec 085). Locks the lesson and then the page, like other page
     * edits. A theory lesson is one long scrolling page, so SLIDE is refused there (422). The page is
     * marked as having unpublished changes only when the value actually changes.
     */
    public LessonPageAdminResponse updatePresentation(UUID id, UpdatePresentationRequest req) {
        lockAndReload(id);
        pages.lockPage(id);
        LessonPage page = pages.findById(id).orElseThrow(LessonPageNotFoundException::new);
        if (req.presentation() == PagePresentation.SLIDE && lessons.findById(page.lessonId())
                .orElseThrow(LessonNotFoundException::new).kind() == LessonKind.THEORY) {
            throw new IllegalArgumentException("Las lecciones de teoría no pueden mostrarse como diapositiva.");
        }
        if (req.presentation() != page.presentation()) {
            pages.updatePresentation(id, req.presentation());
            pages.markDraftChanged(id);
        }
        return toAdmin(pages.findById(id).orElseThrow(LessonPageNotFoundException::new));
    }

    public void delete(UUID id) {
        LessonPage page = lockAndReload(id);
        requireRegular(page.lessonId());
        pages.deleteById(id);
        compact(page.lessonId());
    }

    /** A theory lesson keeps its single page: pages can be neither added nor removed. */
    private void requireRegular(UUID lessonId) {
        if (lessons.findById(lessonId).orElseThrow(LessonNotFoundException::new).kind()
                == LessonKind.THEORY) {
            throw new TheoryLessonPageException();
        }
    }

    /** Finds the page, locks its lesson, then re-reads it so decisions use locked state. */
    private LessonPage lockAndReload(UUID id) {
        LessonPage page = pages.findById(id).orElseThrow(LessonPageNotFoundException::new);
        lessons.lockLesson(page.lessonId());
        return pages.findById(id).orElseThrow(LessonPageNotFoundException::new);
    }

    /** Rewrites positions as 0..n-1 in current order. */
    private void compact(UUID lessonId) {
        List<LessonPage> list = pages.findByLesson(lessonId);
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i).displayOrder() != i) {
                pages.setOrder(list.get(i).id(), i);
            }
        }
    }

    private static String description(LessonPageRequest req) {
        return req.description() == null ? "" : req.description().trim();
    }

    private LessonPageAdminResponse toAdmin(LessonPage p) {
        return new LessonPageAdminResponse(p.id(), p.lessonId(),
                lessons.findById(p.lessonId()).orElseThrow(LessonNotFoundException::new).kind(),
                p.title(), p.description(), p.displayOrder() + 1, p.createdAt(), p.updatedAt(),
                p.status(), p.publishedAt(), p.vocabulary(), p.presentation());
    }
}

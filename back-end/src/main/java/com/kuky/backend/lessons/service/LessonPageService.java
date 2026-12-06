package com.kuky.backend.lessons.service;

import com.kuky.backend.courses.exception.CourseNotFoundException;
import com.kuky.backend.courses.model.Course;
import com.kuky.backend.courses.repository.CourseRepository;
import com.kuky.backend.lessons.dto.LessonPageAdminResponse;
import com.kuky.backend.lessons.dto.LessonPageRequest;
import com.kuky.backend.lessons.dto.LessonPageResponse;
import com.kuky.backend.lessons.dto.LessonViewResponse;
import com.kuky.backend.lessons.dto.PageBlockResponse;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.repository.PageBlockRepository;
import com.kuky.backend.lessons.exception.LessonNotFoundException;
import com.kuky.backend.lessons.exception.TheoryLessonPageException;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.exception.LessonPageLimitException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.model.Lesson;
import com.kuky.backend.lessons.model.LessonPage;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.units.exception.UnitNotFoundException;
import com.kuky.backend.units.model.Unit;
import com.kuky.backend.units.repository.UnitRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Lesson pages: the public lesson view and the teacher's create/edit/delete. Every mutation runs
 * in one transaction that first locks the lesson row, so the 50-page limit and the contiguous
 * positions hold under concurrent requests.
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

    @Transactional(readOnly = true)
    public LessonViewResponse getLessonView(UUID lessonId) {
        Lesson lesson = lessons.findById(lessonId).orElseThrow(LessonNotFoundException::new);
        Unit unit = units.findById(lesson.unitId()).orElseThrow(UnitNotFoundException::new);
        Course course = courses.findById(unit.courseId()).orElseThrow(CourseNotFoundException::new);
        // findByLesson lists each page's top-level blocks first, then the children of its groups.
        List<PageBlock> all = blocks.findByLesson(lessonId);
        // Buttons that are answers of a PLAYABLE activity carry its id (spec 074); the correct one is never named.
        // Spec 075: blocks linked to a PLAYABLE linked drag-and-drop activity carry its id and their role
        // (item or target); the page order of the targets goes out as `targetIds`, never the accepted items.
        Map<UUID, UUID> activityOfButton = new HashMap<>();
        Map<UUID, String> roleOf = new HashMap<>();
        Map<UUID, com.fasterxml.jackson.databind.JsonNode> linkedPublic = new HashMap<>();
        java.util.Set<UUID> hiddenActivities = new java.util.HashSet<>();
        java.util.List<PageBlock> pageBlocks = new ArrayList<>(all);
        for (PageBlock b : all) {
            if ("ACTIVITY".equals(b.type())) {
                List<UUID> answers = ActivityContent.existingAnswers(b.content(), all);
                if (ActivityContent.isPlayable(b.content(), answers)) {
                    answers.forEach(a -> activityOfButton.putIfAbsent(a, b.id()));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("FILL_ANSWER".equals(b.type())) {
                UUID input = FillAnswerContent.existingInput(b.content(), all);
                if (input != null && FillAnswerContent.isPlayable(b.content(), all)) {
                    activityOfButton.putIfAbsent(input, b.id());
                    roleOf.putIfAbsent(input, "INPUT");
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("MULTI_BLANK".equals(b.type())) {
                java.util.List<PageBlock> samePage = pageBlocks.stream()
                        .filter(o -> o.lessonPageId().equals(b.lessonPageId())).toList();
                if (MultiBlankContent.isPlayable(b.content(), samePage)) {
                    MultiBlankContent.existingInputIds(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "BLANK");
                    });
                    linkedPublic.put(b.id(), MultiBlankContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("MATCHING".equals(b.type())) {
                java.util.List<PageBlock> samePage = pageBlocks.stream()
                        .filter(o -> o.lessonPageId().equals(b.lessonPageId())).toList();
                if (MatchingContent.isPlayable(b.content(), samePage)) {
                    MatchingContent.existingLeft(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "LEFT");
                    });
                    MatchingContent.existingRight(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "RIGHT");
                    });
                    linkedPublic.put(b.id(), MatchingContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            } else if ("DRAG_DROP_LINKED".equals(b.type())) {
                java.util.List<PageBlock> samePage = pageBlocks.stream()
                        .filter(o -> o.lessonPageId().equals(b.lessonPageId())).toList();
                if (LinkedDragDropContent.isPlayable(b.content(), samePage)) {
                    LinkedDragDropContent.existingItems(b.content(), samePage).forEach(i -> {
                        activityOfButton.putIfAbsent(i, b.id());
                        roleOf.putIfAbsent(i, "ITEM");
                    });
                    LinkedDragDropContent.existingTargets(b.content(), samePage).forEach(t -> {
                        activityOfButton.putIfAbsent(t, b.id());
                        roleOf.putIfAbsent(t, "TARGET");
                    });
                    linkedPublic.put(b.id(), LinkedDragDropContent.publicView(b.content(), samePage));
                } else {
                    hiddenActivities.add(b.id());
                }
            }
        }
        Map<UUID, List<PageBlockResponse>> childrenByGroup = new HashMap<>();
        for (PageBlock b : all) {
            if (b.parentBlockId() != null) {
                childrenByGroup.computeIfAbsent(b.parentBlockId(), k -> new ArrayList<>())
                        .add(new PageBlockResponse(b.id(), b.type(), b.publicContent(),
                                b.rowIndex() + 1, null, activityOfButton.get(b.id()), roleOf.get(b.id())));
            }
        }
        Map<UUID, List<PageBlockResponse>> blocksByPage = new HashMap<>();
        for (PageBlock b : all) {
            if (b.parentBlockId() == null) {
                // An activity visitors cannot play yet (under 2 answers, or none marked correct) is hidden.
                if (hiddenActivities.contains(b.id())) {
                    continue;
                }
                List<PageBlockResponse> children = "GROUP".equals(b.type())
                        ? childrenByGroup.getOrDefault(b.id(), List.of()) : null;
                blocksByPage.computeIfAbsent(b.lessonPageId(), k -> new ArrayList<>())
                        .add(new PageBlockResponse(b.id(), b.type(),
                                linkedPublic.getOrDefault(b.id(), b.publicContent()),
                                b.rowIndex() + 1, children, activityOfButton.get(b.id()),
                                roleOf.get(b.id())));
            }
        }
        return new LessonViewResponse(
                new LessonViewResponse.LessonInfo(lesson.id(), lesson.title(), lesson.description(), lesson.kind(),
                        unit.id(), unit.title(), course.id(), course.name(),
                        lessons.findNextNonEmptyLessonId(unit.id(), lesson.displayOrder()).orElse(null)),
                pages.findByLesson(lessonId).stream()
                        .map(p -> new LessonPageResponse(p.id(), p.title(), p.description(),
                                blocksByPage.getOrDefault(p.id(), List.of())))
                        .toList());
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
        return toAdmin(pages.findById(page.id()).orElseThrow(LessonPageNotFoundException::new));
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
                p.title(), p.description(), p.displayOrder() + 1, p.createdAt(), p.updatedAt());
    }
}

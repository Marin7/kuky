package com.kuky.backend.lessons.service;

import com.kuky.backend.lessons.dto.ActivityImportCheckResponse;
import com.kuky.backend.lessons.dto.ImportProblem;
import com.kuky.backend.lessons.dto.PageBlockAdminResponse;
import com.kuky.backend.lessons.exception.ActivityImportInvalidException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.exception.PageBlockLimitException;
import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.model.LessonPage;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.LessonRepository;
import com.kuky.backend.lessons.repository.PageBlockRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Spec 090: imports one activity, with the blocks it links, from a pasted {@code kuky-activity} document.
 * Everything is created through {@link PageBlockService} (so every existing guard runs) inside this one
 * transaction: any failure leaves the page exactly as it was. The new blocks go after the page's content,
 * in the draft; nothing is published.
 */
@Service
@Transactional
public class ActivityImportService {

    private final PageBlockService pageBlocks;
    private final PageBlockRepository blocks;
    private final LessonPageRepository pages;
    private final LessonRepository lessons;

    public ActivityImportService(PageBlockService pageBlocks, PageBlockRepository blocks,
                                 LessonPageRepository pages, LessonRepository lessons) {
        this.pageBlocks = pageBlocks;
        this.blocks = blocks;
        this.pages = pages;
        this.lessons = lessons;
    }

    /** The dry run: every problem the import would meet (page-level ones at {@code $}); writes nothing. */
    @Transactional(readOnly = true)
    public ActivityImportCheckResponse check(UUID pageId, String text) {
        LessonPage page = pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        ActivityImport.Result result = ActivityImport.parse(text);
        List<ImportProblem> problems = new ArrayList<>(result.problems());
        if (isTheory(page)) {
            problems.add(0, new ImportProblem("$", THEORY));
        } else if (result.blockCount() > roomLeft(pageId)) {
            problems.add(0, new ImportProblem("$", roomMessage(pageId, result.blockCount())));
        }
        return new ActivityImportCheckResponse(problems, result.blockCount());
    }

    /** Creates everything, or nothing; returns the page's top-level blocks afterwards. */
    public List<PageBlockAdminResponse> importActivity(UUID pageId, String text) {
        LessonPage page = pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        if (isTheory(page)) {
            throw new IllegalArgumentException(THEORY);
        }
        pages.lockPage(pageId);
        // What is on the page now, read under the lock: it keeps its place, the import goes after it.
        List<List<UUID>> rows = new ArrayList<>();
        Map<UUID, List<List<UUID>>> groups = new LinkedHashMap<>();
        for (List<PageBlock> row : byRow(blocks.findTopLevel(pageId))) {
            rows.add(new ArrayList<>(row.stream().map(PageBlock::id).toList()));
            for (PageBlock b : row) {
                if ("GROUP".equals(b.type())) {
                    groups.put(b.id(), byRow(blocks.findChildren(b.id())).stream()
                            .map(r -> r.stream().map(PageBlock::id).toList()).toList());
                }
            }
        }
        int room = roomLeft(pageId);

        ActivityImport.Result result = ActivityImport.parse(text);
        if (!result.ok()) {
            throw new ActivityImportInvalidException(result.problems());
        }
        ActivityImport.Plan plan = result.plan();
        if (plan.blockCount() > room) {
            throw new PageBlockLimitException();
        }

        Map<UUID, UUID> real = new HashMap<>();
        for (ActivityImport.PlannedBlock b : plan.blocks()) {
            UUID parent = b.parentId() == null ? null : real.get(b.parentId());
            PageBlockAdminResponse created = pageBlocks.create(pageId, b.type(), b.content(), null, parent);
            real.put(b.id(), created.id());
        }
        PageBlockAdminResponse activity = pageBlocks.create(pageId, plan.activityType(),
                plan.activityContent(real), null, null);
        real.put(plan.activityId(), activity.id());

        for (List<UUID> row : plan.rows()) {
            rows.add(row.stream().map(real::get).toList());
        }
        plan.groups().forEach((group, childRows) -> groups.put(real.get(group),
                childRows.stream().map(r -> r.stream().map(real::get).toList()).toList()));
        return pageBlocks.applyLayout(pageId, rows, groups);
    }

    private static final String THEORY = "Las lecciones de teoría no admiten actividades.";

    private boolean isTheory(LessonPage page) {
        return lessons.findById(page.lessonId()).map(l -> l.kind() == LessonKind.THEORY).orElse(false);
    }

    private int roomLeft(UUID pageId) {
        return PageBlockService.MAX_BLOCKS - blocks.countByPage(pageId);
    }

    private String roomMessage(UUID pageId, int needed) {
        int room = Math.max(0, roomLeft(pageId));
        return "La página solo tiene sitio para " + room + " bloques más y la actividad necesita " + needed
                + " (máximo " + PageBlockService.MAX_BLOCKS + " por página).";
    }

    /** Blocks (already in reading order) split into their rows. */
    private static List<List<PageBlock>> byRow(List<PageBlock> list) {
        List<List<PageBlock>> out = new ArrayList<>();
        int current = Integer.MIN_VALUE;
        for (PageBlock b : list) {
            if (out.isEmpty() || b.rowIndex() != current) {
                out.add(new ArrayList<>());
                current = b.rowIndex();
            }
            out.get(out.size() - 1).add(b);
        }
        return out;
    }
}

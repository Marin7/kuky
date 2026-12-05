package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.kuky.backend.lessons.dto.PageBlockAdminResponse;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.exception.PageBlockLimitException;
import com.kuky.backend.lessons.exception.PageBlockNotFoundException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.PageBlockRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;

/**
 * Content blocks of a lesson page. Every mutation runs in one transaction that first locks the
 * page row, so the 30-block limit and the contiguous positions hold under concurrent requests.
 * Content is always normalized ({@link RichTextDocument}) before it is stored.
 */
@Service
@Transactional
public class PageBlockService {

    static final int MAX_BLOCKS = 30;
    static final String TYPE_TEXT = "TEXT";
    static final int MAX_TEXT_LENGTH = 10_000;

    private final PageBlockRepository blocks;
    private final LessonPageRepository pages;

    public PageBlockService(PageBlockRepository blocks, LessonPageRepository pages) {
        this.blocks = blocks;
        this.pages = pages;
    }

    @Transactional(readOnly = true)
    public List<PageBlockAdminResponse> listAdmin(UUID pageId) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        return blocks.findByPage(pageId).stream().map(PageBlockService::toAdmin).toList();
    }

    public PageBlockAdminResponse create(UUID pageId, String type, JsonNode content) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(pageId);
        int count = blocks.countByPage(pageId);
        if (count >= MAX_BLOCKS) {
            throw new PageBlockLimitException();
        }
        return toAdmin(blocks.insert(pageId, type, normalizeContent(type, content), count));
    }

    public PageBlockAdminResponse update(UUID id, JsonNode content) {
        PageBlock block = lockAndReload(id);
        blocks.updateContent(id, normalizeContent(block.type(), content));
        return toAdmin(blocks.findById(id).orElseThrow(PageBlockNotFoundException::new));
    }

    public void delete(UUID id) {
        PageBlock block = lockAndReload(id);
        blocks.deleteById(id);
        compact(block.lessonPageId());
    }

    /** Takes the page's complete id list in the new order; any mismatch is a 422. */
    public List<PageBlockAdminResponse> reorder(UUID pageId, List<UUID> ids) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(pageId);
        List<PageBlock> current = blocks.findByPage(pageId);
        if (ids.size() != current.size()
                || !new HashSet<>(ids).equals(new HashSet<>(current.stream().map(PageBlock::id).toList()))) {
            throw new IllegalArgumentException(
                    "La lista debe contener exactamente los bloques de la página, sin repetir.");
        }
        for (int i = 0; i < ids.size(); i++) {
            blocks.setOrder(ids.get(i), i);
        }
        return blocks.findByPage(pageId).stream().map(PageBlockService::toAdmin).toList();
    }

    /** Finds the block, locks its page, then re-reads it so decisions use locked state. */
    private PageBlock lockAndReload(UUID id) {
        PageBlock block = blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
        pages.lockPage(block.lessonPageId());
        return blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
    }

    /** Rewrites positions as 0..n-1 in current order. */
    private void compact(UUID pageId) {
        List<PageBlock> list = blocks.findByPage(pageId);
        for (int i = 0; i < list.size(); i++) {
            if (list.get(i).displayOrder() != i) {
                blocks.setOrder(list.get(i).id(), i);
            }
        }
    }

    /** Per-type validation + normalization; the only way content reaches the database. */
    private static JsonNode normalizeContent(String type, JsonNode content) {
        if (!TYPE_TEXT.equals(type)) {
            throw new IllegalArgumentException("Tipo de bloque no válido.");
        }
        JsonNode doc = RichTextDocument.normalize(content);
        if (!RichTextDocument.hasVisibleText(doc)) {
            throw new IllegalArgumentException("El texto no puede estar vacío.");
        }
        if (RichTextDocument.visibleLength(doc) > MAX_TEXT_LENGTH) {
            throw new IllegalArgumentException(
                    "El texto no puede superar los " + MAX_TEXT_LENGTH + " caracteres.");
        }
        return doc;
    }

    private static PageBlockAdminResponse toAdmin(PageBlock b) {
        return new PageBlockAdminResponse(b.id(), b.lessonPageId(), b.type(), b.content(),
                b.displayOrder() + 1, b.createdAt(), b.updatedAt());
    }
}

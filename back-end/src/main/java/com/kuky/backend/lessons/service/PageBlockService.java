package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.kuky.backend.lessons.dto.PageBlockAdminResponse;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.LessonImageNotFoundException;
import com.kuky.backend.lessons.exception.LessonPageNotFoundException;
import com.kuky.backend.lessons.exception.PageBlockLimitException;
import com.kuky.backend.lessons.exception.PageBlockNotFoundException;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.repository.LessonImageRepository;
import com.kuky.backend.lessons.repository.LessonPageRepository;
import com.kuky.backend.lessons.repository.PageBlockRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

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
    static final String TYPE_IMAGE = "IMAGE";
    static final int MAX_IMAGE_TEXT_LENGTH = 200;
    static final String TYPE_BUTTON = "BUTTON";
    static final String TYPE_TEXT_INPUT = "TEXT_INPUT";
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final PageBlockRepository blocks;
    private final LessonPageRepository pages;
    private final LessonImageRepository images;

    public PageBlockService(PageBlockRepository blocks, LessonPageRepository pages,
                            LessonImageRepository images) {
        this.blocks = blocks;
        this.pages = pages;
        this.images = images;
    }

    @Transactional(readOnly = true)
    public List<PageBlockAdminResponse> listAdmin(UUID pageId) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        return blocks.findByPage(pageId).stream().map(PageBlockService::toAdmin).toList();
    }

    public PageBlockAdminResponse create(UUID pageId, String type, JsonNode content, UUID imageId) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(pageId);
        JsonNode normalized = normalizeContent(type, content);
        if (TYPE_IMAGE.equals(type)) {
            if (imageId == null) {
                throw new IllegalArgumentException("Falta la imagen del bloque.");
            }
            images.findById(imageId).orElseThrow(LessonImageNotFoundException::new);
        } else if (imageId != null) {
            throw new IllegalArgumentException("Solo los bloques de imagen llevan una imagen.");
        }
        int count = blocks.countByPage(pageId);
        if (count >= MAX_BLOCKS) {
            throw new PageBlockLimitException();
        }
        try {
            return toAdmin(blocks.insert(pageId, type, normalized, count, imageId));
        } catch (DataIntegrityViolationException e) {
            // The image was deleted between the check and the insert.
            throw new LessonImageNotFoundException();
        }
    }

    public PageBlockAdminResponse update(UUID id, JsonNode content, UUID imageId) {
        PageBlock block = lockAndReload(id);
        if (imageId != null) {
            if (!TYPE_IMAGE.equals(block.type())) {
                throw new IllegalArgumentException("Solo los bloques de imagen llevan una imagen.");
            }
            images.findById(imageId).orElseThrow(LessonImageNotFoundException::new);
        }
        blocks.updateContent(id, normalizeContent(block.type(), content));
        if (imageId != null) {
            try {
                blocks.setImage(id, imageId);
            } catch (DataIntegrityViolationException e) {
                throw new LessonImageNotFoundException();
            }
        }
        return toAdmin(blocks.findById(id).orElseThrow(PageBlockNotFoundException::new));
    }

    public void delete(UUID id) {
        PageBlock block = lockAndReload(id);
        blocks.deleteById(id);
        compact(block.lessonPageId());
    }

    /**
     * Takes the page's complete arrangement (rows top to bottom, each row left to right); any
     * mismatch, empty row or row over {@link PageLayout#MAX_PER_ROW} is a 422.
     */
    public List<PageBlockAdminResponse> applyLayout(UUID pageId, List<List<UUID>> rows) {
        pages.findById(pageId).orElseThrow(LessonPageNotFoundException::new);
        pages.lockPage(pageId);
        Set<UUID> existing = blocks.findByPage(pageId).stream().map(PageBlock::id)
                .collect(Collectors.toSet());
        PageLayout.validate(rows, existing);
        int order = 0;
        for (int r = 0; r < rows.size(); r++) {
            for (UUID id : rows.get(r)) {
                blocks.setPosition(id, order++, r);
            }
        }
        return blocks.findByPage(pageId).stream().map(PageBlockService::toAdmin).toList();
    }

    /** Finds the block, locks its page, then re-reads it so decisions use locked state. */
    private PageBlock lockAndReload(UUID id) {
        PageBlock block = blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
        pages.lockPage(block.lessonPageId());
        return blocks.findById(id).orElseThrow(PageBlockNotFoundException::new);
    }

    /**
     * Rewrites positions as 0..n-1 and rows as 0..r-1 in current order, keeping which blocks share
     * a row (a row left empty disappears; a row left with one block is a normal single row).
     */
    private void compact(UUID pageId) {
        List<PageBlock> list = blocks.findByPage(pageId);
        int row = -1;
        int lastOriginalRow = -1;
        for (int i = 0; i < list.size(); i++) {
            PageBlock b = list.get(i);
            if (b.rowIndex() != lastOriginalRow) {
                row++;
                lastOriginalRow = b.rowIndex();
            }
            if (b.displayOrder() != i || b.rowIndex() != row) {
                blocks.setPosition(b.id(), i, row);
            }
        }
    }

    /** Per-type validation + normalization; the only way content reaches the database. */
    private static JsonNode normalizeContent(String type, JsonNode content) {
        if (TYPE_IMAGE.equals(type)) {
            return normalizeImageContent(content);
        }
        if (TYPE_BUTTON.equals(type)) {
            return ButtonContent.normalize(content);
        }
        if (TYPE_TEXT_INPUT.equals(type)) {
            return TextInputContent.normalize(content);
        }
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

    /** IMAGE content is just plain-text alt + caption, each trimmed, control-free and ≤ 200. */
    private static JsonNode normalizeImageContent(JsonNode content) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("alt", cleanText(content == null ? null : content.get("alt"), "La descripción"));
        node.put("caption", cleanText(content == null ? null : content.get("caption"), "El pie de foto"));
        return node;
    }

    private static String cleanText(JsonNode value, String label) {
        String raw = value == null || !value.isTextual() ? "" : value.asText();
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(' ');
            } else if (!Character.isISOControl(c)) {
                sb.append(c);
            }
        }
        String text = sb.toString().trim();
        if (text.length() > MAX_IMAGE_TEXT_LENGTH) {
            throw new IllegalArgumentException(
                    label + " no puede superar los " + MAX_IMAGE_TEXT_LENGTH + " caracteres.");
        }
        return text;
    }

    private static PageBlockAdminResponse toAdmin(PageBlock b) {
        return new PageBlockAdminResponse(b.id(), b.lessonPageId(), b.type(), b.viewContent(),
                b.displayOrder() + 1, b.rowIndex() + 1, b.createdAt(), b.updatedAt());
    }
}

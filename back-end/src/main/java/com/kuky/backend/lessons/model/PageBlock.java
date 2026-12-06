package com.kuky.backend.lessons.model;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.UUID;

/**
 * A content block of a lesson page. {@code displayOrder} is contiguous (0..n-1) within its page.
 * IMAGE blocks reference a library image ({@code imageId}, {@code imageVersion}); their stored
 * {@code content} holds only {@code alt} and {@code caption}. {@code rowIndex} is the 0-based row
 * the block sits in (blocks sharing it are side by side, in {@code displayOrder} order).
 * {@code parentBlockId} is null for a top-level block and the GROUP block it belongs to for a child;
 * children are numbered by {@code displayOrder} inside their group and arranged in rows of 1..2 by {@code rowIndex}, like the top level.
 */
public record PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                        int displayOrder, Instant createdAt, Instant updatedAt,
                        UUID imageId, Integer imageVersion, int rowIndex,
                        UUID parentBlockId) {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    /**
     * Content for non-teacher callers (the only accessor allowed on public paths): like
     * {@link #viewContent()}, but an ACTIVITY, FILL_ANSWER, TRUE_FALSE or DRAG_DROP_LINKED keeps just
     * {@code prompt}, and a DRAG_DROP just {@code prompt}, the chips (id + label) and {@code bankReusable}
     * — never the correct answer(s) or the explanation.
     */
    public JsonNode publicContent() {
        if ("DRAG_DROP".equals(type)) {
            return com.kuky.backend.lessons.service.DragDropContent.publicView(content);
        }
        if (!"ACTIVITY".equals(type) && !"FILL_ANSWER".equals(type) && !"TRUE_FALSE".equals(type)
                && !"DRAG_DROP_LINKED".equals(type)) {
            return viewContent();
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.set("prompt", content.path("prompt"));
        return node;
    }

    /** Content as clients see it: IMAGE blocks add {@code imageId} and {@code version}. */
    public JsonNode viewContent() {
        if (!"IMAGE".equals(type) || imageId == null) {
            return content;
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("imageId", imageId.toString());
        node.put("version", imageVersion == null ? 1 : imageVersion);
        node.put("alt", content.path("alt").asText(""));
        node.put("caption", content.path("caption").asText(""));
        return node;
    }
}

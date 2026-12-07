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
 * FLIP_CARD blocks (spec 080) reference up to two library images, {@code frontImageId} and
 * {@code backImageId} (with their versions); their stored {@code content} never holds the ids.
 * BUTTON and FLIP_CARD blocks may reference a library audio clip (spec 081, {@code audioId} and
 * {@code audioVersion}); like the pictures, the id lives in a column, never in the stored {@code content}.
 * {@code translations} holds the block's optional Romanian/English texts (spec 082, {@code null} = none),
 * in its own column; public paths must read it through {@link #publicTranslations()} only.
 */
public record PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                        int displayOrder, Instant createdAt, Instant updatedAt,
                        UUID imageId, Integer imageVersion, int rowIndex,
                        UUID parentBlockId,
                        UUID frontImageId, Integer frontImageVersion,
                        UUID backImageId, Integer backImageVersion,
                        UUID audioId, Integer audioVersion,
                        JsonNode translations) {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    /** A block without translations. */
    public PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                     int displayOrder, Instant createdAt, Instant updatedAt,
                     UUID imageId, Integer imageVersion, int rowIndex, UUID parentBlockId,
                     UUID frontImageId, Integer frontImageVersion,
                     UUID backImageId, Integer backImageVersion,
                     UUID audioId, Integer audioVersion) {
        this(id, lessonPageId, type, content, displayOrder, createdAt, updatedAt, imageId, imageVersion,
                rowIndex, parentBlockId, frontImageId, frontImageVersion, backImageId, backImageVersion,
                audioId, audioVersion, null);
    }

    /** A block without audio. */
    public PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                     int displayOrder, Instant createdAt, Instant updatedAt,
                     UUID imageId, Integer imageVersion, int rowIndex, UUID parentBlockId,
                     UUID frontImageId, Integer frontImageVersion,
                     UUID backImageId, Integer backImageVersion) {
        this(id, lessonPageId, type, content, displayOrder, createdAt, updatedAt, imageId, imageVersion,
                rowIndex, parentBlockId, frontImageId, frontImageVersion, backImageId, backImageVersion,
                null, null);
    }

    /** A block without flip-card images (every type but FLIP_CARD). */
    public PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                     int displayOrder, Instant createdAt, Instant updatedAt,
                     UUID imageId, Integer imageVersion, int rowIndex, UUID parentBlockId) {
        this(id, lessonPageId, type, content, displayOrder, createdAt, updatedAt, imageId, imageVersion,
                rowIndex, parentBlockId, null, null, null, null);
    }

    /**
     * Content for non-teacher callers (the only accessor allowed on public paths): like
     * {@link #viewContent()}, but an ACTIVITY, FILL_ANSWER or DRAG_DROP_LINKED keeps just
     * {@code prompt} (a MULTI_BLANK and a MATCHING likewise) — never the correct answer(s) or the explanation.
     */
    public JsonNode publicContent() {
        if (!"ACTIVITY".equals(type) && !"FILL_ANSWER".equals(type)
                && !"DRAG_DROP_LINKED".equals(type) && !"MULTI_BLANK".equals(type)
                && !"MATCHING".equals(type)) {
            return viewContent();
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.set("prompt", content.path("prompt"));
        return node;
    }

    /**
     * Translations for non-teacher callers (spec 082; the only translations accessor allowed on public
     * paths, the companion of {@link #publicContent()}): TEXT and FLIP_CARD keep everything; an activity
     * (ACTIVITY, FILL_ANSWER, MULTI_BLANK, MATCHING, DRAG_DROP_LINKED) keeps only each language's
     * {@code prompt} — its explanation leaves the server only with a correct check or a reveal. Other
     * types, or nothing left, give {@code null}.
     */
    public JsonNode publicTranslations() {
        if (translations == null || !translations.isObject()) {
            return null;
        }
        if ("TEXT".equals(type) || "FLIP_CARD".equals(type)) {
            return translations;
        }
        if (!"ACTIVITY".equals(type) && !"FILL_ANSWER".equals(type) && !"MULTI_BLANK".equals(type)
                && !"MATCHING".equals(type) && !"DRAG_DROP_LINKED".equals(type)) {
            return null;
        }
        ObjectNode result = MAPPER.createObjectNode();
        translations.properties().forEach(language -> {
            JsonNode prompt = language.getValue().get("prompt");
            if (prompt != null && prompt.isTextual() && !prompt.asText().isEmpty()) {
                result.putObject(language.getKey()).put("prompt", prompt.asText());
            }
        });
        return result.isEmpty() ? null : result;
    }

    /**
     * Content as clients see it: IMAGE blocks add {@code imageId} and {@code version}; a FLIP_CARD
     * adds them to each side whose kind is IMAGE. A BUTTON or FLIP_CARD with a clip adds
     * {@code audioId} and {@code audioVersion} (spec 081; not secret).
     */
    public JsonNode viewContent() {
        if ("FLIP_CARD".equals(type)) {
            return withAudio(flipCardView());
        }
        if ("BUTTON".equals(type)) {
            return withAudio(content);
        }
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

    private JsonNode flipCardView() {
        if (!(content instanceof ObjectNode stored)) {
            return content;
        }
        ObjectNode node = stored.deepCopy();
        withImage(node, "front", frontImageId, frontImageVersion);
        withImage(node, "back", backImageId, backImageVersion);
        return node;
    }

    private JsonNode withAudio(JsonNode node) {
        if (audioId == null || !(node instanceof ObjectNode object)) {
            return node;
        }
        ObjectNode copy = object == content ? object.deepCopy() : object;
        copy.put("audioId", audioId.toString());
        copy.put("audioVersion", audioVersion == null ? 1 : audioVersion);
        return copy;
    }

    private static void withImage(ObjectNode card, String side, UUID id, Integer version) {
        if (id != null && card.get(side) instanceof ObjectNode face
                && "IMAGE".equals(face.path("kind").asText())) {
            face.put("imageId", id.toString());
            face.put("version", version == null ? 1 : version);
        }
    }
}

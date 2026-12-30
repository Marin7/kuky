package com.kuky.backend.lessons.model;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * A content block of a lesson page. {@code displayOrder} is contiguous (0..n-1) within its page.
 * IMAGE blocks reference a library image ({@code imageId}, {@code imageVersion}); their stored
 * {@code content} holds only {@code alt} and {@code caption}. {@code rowIndex} is the 0-based row
 * the block sits in (blocks sharing it are side by side, in {@code displayOrder} order).
 * {@code parentBlockId} is null for a top-level block and the GROUP block it belongs to for a child;
 * children are numbered by {@code displayOrder} inside their group and arranged in rows of 1..6 by {@code rowIndex}, like the top level.
 * FLIP_CARD blocks (spec 080) reference up to two library images, {@code frontImageId} and
 * {@code backImageId} (with their versions); their stored {@code content} never holds the ids.
 * BUTTON, FLIP_CARD, TEXT, IMAGE and TEXT_INPUT blocks may reference a library audio clip (specs 081 and
 * 097, {@code audioId} and {@code audioVersion}); like the pictures, the id lives in a column, never in the stored {@code content}.
 * A CHAT (spec 098) or SCENE (spec 099) block may use several clips, so their ids do live in its {@code content};
 * {@code chatAudioVersions} maps each to its version (null for every other type).
 */
public record PageBlock(UUID id, UUID lessonPageId, String type, JsonNode content,
                        int displayOrder, Instant createdAt, Instant updatedAt,
                        UUID imageId, Integer imageVersion, int rowIndex,
                        UUID parentBlockId,
                        UUID frontImageId, Integer frontImageVersion,
                        UUID backImageId, Integer backImageVersion,
                        UUID audioId, Integer audioVersion,
                        Map<String, Integer> chatAudioVersions) {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    /** Every type but CHAT and SCENE. */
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
     * {@code prompt} (a MULTI_BLANK, a MATCHING, a SORT, a CLASSIFY, a FIND_ERRORS, a CHAT and a SCENE likewise) — never the correct answer(s) or the explanation.
     */
    public JsonNode publicContent() {
        if (!"ACTIVITY".equals(type) && !"FILL_ANSWER".equals(type)
                && !"DRAG_DROP_LINKED".equals(type) && !"MULTI_BLANK".equals(type)
                && !"MATCHING".equals(type) && !"SORT".equals(type) && !"CLASSIFY".equals(type)
                && !"FIND_ERRORS".equals(type) && !"CHAT".equals(type) && !"SCENE".equals(type)) {
            return viewContent();
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.set("prompt", content.path("prompt"));
        if ("ACTIVITY".equals(type) && content.path("soundOnCorrect").asBoolean(false)) {
            node.put("soundOnCorrect", true); // how it behaves, not which answer is right
        }
        return node;
    }

    /**
     * Content as clients see it: IMAGE blocks add {@code imageId} and {@code version}; a FLIP_CARD
     * adds them to each side whose kind is IMAGE. A BUTTON, FLIP_CARD, TEXT, IMAGE or TEXT_INPUT
     * with a clip adds {@code audioId} and {@code audioVersion} (specs 081, 097; not secret); a CHAT or SCENE adds {@code audioVersion} to each audio message.
     */
    public JsonNode viewContent() {
        if ("FLIP_CARD".equals(type)) {
            return withAudio(flipCardView());
        }
        if ("BUTTON".equals(type) || "TEXT".equals(type) || "TEXT_INPUT".equals(type)) {
            return withAudio(content);
        }
        if ("CHAT".equals(type) || "SCENE".equals(type)) {
            return chatView();
        }
        if (!"IMAGE".equals(type)) {
            return content;
        }
        if (imageId == null) {
            return withAudio(content);
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("imageId", imageId.toString());
        node.put("version", imageVersion == null ? 1 : imageVersion);
        node.put("alt", content.path("alt").asText(""));
        node.put("caption", content.path("caption").asText(""));
        return withAudio(node);
    }

    private JsonNode chatView() {
        if (chatAudioVersions == null || chatAudioVersions.isEmpty()) {
            return content;
        }
        JsonNode view = content.deepCopy();
        for (JsonNode message : view.path("messages")) {
            if (message instanceof ObjectNode node && node.path("audioId").isTextual()) {
                node.put("audioVersion", chatAudioVersions.getOrDefault(node.get("audioId").asText(), 1));
            }
        }
        return view;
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

package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;

import java.util.Set;
import java.util.UUID;

/**
 * Reads the optional library audio clip of a block from its request content (spec 081; since spec 097
 * also of a TEXT, IMAGE or TEXT_INPUT block). The id travels inside {@code content} as {@code audioId} but is stored in the block's
 * {@code audio_id} column; the whitelist normalizers of every block type drop the key, so the stored
 * JSONB never contains it. Pure and stateless.
 */
public final class BlockAudio {

    private static final Set<String> TYPES = Set.of("BUTTON", "FLIP_CARD", "TEXT", "IMAGE", "TEXT_INPUT");

    private BlockAudio() {}

    /** Whether blocks of this type may carry a clip. */
    public static boolean accepts(String type) {
        return TYPES.contains(type);
    }

    /**
     * The clip id, or {@code null} when {@code audioId} is absent or JSON null (= no audio).
     *
     * @throws IllegalArgumentException when {@code audioId} is present but not a UUID string (→ 422)
     */
    public static UUID idOf(JsonNode content) {
        JsonNode node = content == null ? null : content.get("audioId");
        if (node == null || node.isNull()) {
            return null;
        }
        if (!node.isTextual()) {
            throw invalid();
        }
        try {
            return UUID.fromString(node.asText());
        } catch (IllegalArgumentException e) {
            throw invalid();
        }
    }

    private static IllegalArgumentException invalid() {
        return new IllegalArgumentException("El audio no es válido.");
    }
}

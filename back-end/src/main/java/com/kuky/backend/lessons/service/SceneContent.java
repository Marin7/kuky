package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.util.List;

/**
 * Rules of SCENE block content (spec 099): {@code {prompt, explanation, character, messages}}, a face-to-face
 * conversation with one of the course's characters. The messages, their problems, the segments and the check are a
 * chat's ({@link ChatContent}); only who speaks is different. Pure (no Spring).
 *
 * <p>Mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code SCENE_CHARACTERS}) and
 * {@code front-end/src/lib/chatActivity.ts} ({@code sceneProblems}) — keep them identical.
 */
public final class SceneContent {

    /** Stored by name: it is the same in every language. */
    public static final List<String> CHARACTERS = List.of("Paula", "Martin", "Chica");

    static final String CHARACTER_REQUIRED = "El personaje («character») debe ser Paula, Martin o Chica.";

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private SceneContent() {}

    static boolean isCharacter(JsonNode value) {
        return value != null && value.isTextual() && CHARACTERS.contains(value.asText());
    }

    /** Returns exactly the stored shape; anything invalid is a 422 (too many messages, a 409). */
    public static ObjectNode normalize(JsonNode content) {
        ObjectNode node = ChatContent.normalizeTexts(content);
        if (!isCharacter(content.get("character"))) {
            throw new IllegalArgumentException(CHARACTER_REQUIRED);
        }
        node.put("character", content.get("character").asText());
        node.set("messages", ChatContent.normalizeMessages(content));
        return node;
    }

    /** Everything that keeps the scene hidden from visitors. */
    public static List<ChatContent.Problem> problems(JsonNode stored) {
        return ChatContent.messageProblems(stored);
    }

    public static boolean isPlayable(JsonNode stored) {
        return stored != null && problems(stored).isEmpty();
    }

    /**
     * {@code {prompt, character, hasAudio, opening}}: never a right reply, the explanation or a later message.
     *
     * @param view the content with the clips' versions ({@code PageBlock.viewContent()})
     */
    public static ObjectNode publicView(JsonNode view) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", view.path("prompt").asText(""));
        node.put("character", view.path("character").asText(""));
        ChatContent.putOpening(node, view);
        return node;
    }
}

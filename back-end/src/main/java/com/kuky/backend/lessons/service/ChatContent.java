package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.exception.ActivityFullException;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Rules of CHAT block content (spec 098): {@code {prompt, explanation, contact, messages: [{text, audioId, reply}]}},
 * a conversation in which a contact writes (or sends a clip) and the learner answers. {@code reply} is null,
 * {@code {kind: "OPTIONS", options: [3], correct}} or {@code {kind: "TEXT", answers}}. Pure (no Spring).
 *
 * <p>Saving only enforces shape and limits; an unfinished conversation has {@link #problems} and is hidden from
 * visitors. Visitors get the conversation in segments: the opening with the page, and each next one only with the
 * right reply (or its reveal), because later messages often give the answer away.
 *
 * <p>A SCENE (spec 099, {@link SceneContent}) keeps its messages in the same shape and shares every rule about them.
 *
 * <p>The limits, the problems and the segments are mirrored in {@code front-end/src/lib/pageBlocks.ts}
 * ({@code CHAT_*}) and {@code front-end/src/lib/chatActivity.ts} — keep them identical.
 */
public final class ChatContent {

    public static final int MAX_PROMPT_LENGTH = 300;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MAX_CONTACT_LENGTH = 40;
    public static final int MAX_MESSAGES = 10;
    public static final int MAX_MESSAGE_LENGTH = 300;
    public static final int OPTIONS = 3;
    public static final int MAX_OPTION_LENGTH = 100;
    public static final int MAX_ANSWERS = 5;
    public static final int MAX_ANSWER_LENGTH = 100;

    /** Ends an accepted reply that takes any country. */
    private static final String COUNTRY = "{país}";

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private ChatContent() {}

    /** Whether blocks of this type hold a conversation: {@code messages} in the shape above. */
    public static boolean isConversation(String type) {
        return "CHAT".equals(type) || "SCENE".equals(type);
    }

    /** What an unfinished conversation is missing. */
    public enum ProblemCode { CONTACT, NO_REPLY, EMPTY_MESSAGE, OPTIONS, CORRECT, ANSWERS }

    /** {@code message} is the 0-based message, or -1 for the whole conversation. */
    public record Problem(ProblemCode code, int message) {}

    // ---- saving ---------------------------------------------------------------------------------------

    /** Returns exactly the stored shape; anything invalid is a 422 (too many messages, a 409). */
    public static ObjectNode normalize(JsonNode content) {
        ObjectNode node = normalizeTexts(content);
        node.put("contact", limited(text(content, "contact", "El nombre del contacto"), MAX_CONTACT_LENGTH,
                "El nombre del contacto"));
        node.set("messages", normalizeMessages(content));
        return node;
    }

    /** {@code {prompt, explanation}}, the start of every conversation. */
    static ObjectNode normalizeTexts(JsonNode content) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la conversación no es válido.");
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", limited(text(content, "prompt", "La instrucción"), MAX_PROMPT_LENGTH, "La instrucción"));
        node.put("explanation",
                limited(text(content, "explanation", "La explicación"), MAX_EXPLANATION_LENGTH, "La explicación"));
        return node;
    }

    /** The conversation's messages in their stored shape. */
    static ArrayNode normalizeMessages(JsonNode content) {
        ArrayNode messages = MAPPER.createArrayNode();
        JsonNode raw = content.get("messages");
        if (raw != null && !raw.isNull()) {
            if (!raw.isArray()) {
                throw new IllegalArgumentException("Los mensajes de la conversación no son válidos.");
            }
            if (raw.size() > MAX_MESSAGES) {
                throw new ActivityFullException("Una conversación admite como máximo " + MAX_MESSAGES + " mensajes.");
            }
            raw.forEach(m -> messages.add(normalizeMessage(m)));
        }
        return messages;
    }

    /** One message in its stored shape: {@code {text, audioId, reply}}. */
    public static ObjectNode normalizeMessage(JsonNode raw) {
        if (raw == null || !raw.isObject()) {
            throw new IllegalArgumentException("Un mensaje de la conversación no es válido.");
        }
        String text = limited(text(raw, "text", "El mensaje"), MAX_MESSAGE_LENGTH, "Un mensaje");
        UUID audioId = BlockAudio.idOf(raw);
        if (audioId != null && !text.isEmpty()) {
            throw new IllegalArgumentException("Un mensaje es de texto o de audio, no las dos cosas.");
        }
        ObjectNode node = MAPPER.createObjectNode();
        node.put("text", text);
        node.put("audioId", audioId == null ? null : audioId.toString());
        node.set("reply", normalizeReply(raw.get("reply")));
        return node;
    }

    private static JsonNode normalizeReply(JsonNode raw) {
        if (raw == null || raw.isNull()) {
            return MAPPER.nullNode();
        }
        String kind = raw.path("kind").asText("");
        ObjectNode node = MAPPER.createObjectNode();
        node.put("kind", kind);
        switch (kind) {
            case "OPTIONS" -> {
                JsonNode options = raw.get("options");
                if (options == null || !options.isArray() || options.size() != OPTIONS) {
                    throw new IllegalArgumentException("Un mensaje con opciones lleva exactamente " + OPTIONS + ".");
                }
                ArrayNode out = node.putArray("options");
                Set<String> seen = new HashSet<>();
                for (JsonNode o : options) {
                    String option = limited(clean(o, "Una opción"), MAX_OPTION_LENGTH, "Una opción");
                    // Exact on purpose: options that differ only in a capital letter are a valid exercise.
                    if (!option.isEmpty() && !seen.add(option)) {
                        throw new IllegalArgumentException("Las opciones de un mensaje deben ser distintas.");
                    }
                    out.add(option);
                }
                JsonNode correct = raw.get("correct");
                if (correct == null || correct.isNull()) {
                    node.putNull("correct");
                } else if (!correct.isInt() || correct.asInt() < 0 || correct.asInt() >= OPTIONS) {
                    throw new IllegalArgumentException("La opción correcta no es válida.");
                } else if (out.get(correct.asInt()).asText().isEmpty()) {
                    node.putNull("correct");
                } else {
                    node.put("correct", correct.asInt());
                }
            }
            case "TEXT" -> {
                JsonNode answers = raw.get("answers");
                ArrayNode out = node.putArray("answers");
                if (answers != null && !answers.isNull()) {
                    if (!answers.isArray()) {
                        throw new IllegalArgumentException("Las respuestas aceptadas no son válidas.");
                    }
                    Set<String> seen = new HashSet<>();
                    for (JsonNode a : answers) {
                        String answer = limited(clean(a, "Una respuesta aceptada"), MAX_ANSWER_LENGTH,
                                "Una respuesta aceptada");
                        if (!answer.isEmpty() && seen.add(FillAnswerContent.matchKey(answer))) {
                            out.add(answer);
                        }
                    }
                    if (out.size() > MAX_ANSWERS) {
                        throw new IllegalArgumentException(
                                "Un mensaje admite como máximo " + MAX_ANSWERS + " respuestas aceptadas.");
                    }
                }
            }
            default -> throw new IllegalArgumentException("El tipo de respuesta de un mensaje no es válido.");
        }
        return node;
    }

    /** The distinct clips of the conversation, in order. */
    public static Set<UUID> audioIds(JsonNode stored) {
        Set<UUID> ids = new LinkedHashSet<>();
        for (JsonNode m : stored.path("messages")) {
            if (m.path("audioId").isTextual()) {
                ids.add(UUID.fromString(m.path("audioId").asText()));
            }
        }
        return ids;
    }

    // ---- completeness ---------------------------------------------------------------------------------

    /** Everything that keeps the conversation hidden from visitors: its own problems first, then per message. */
    public static List<Problem> problems(JsonNode stored) {
        List<Problem> out = new ArrayList<>();
        if (stored.path("contact").asText("").isEmpty()) {
            out.add(new Problem(ProblemCode.CONTACT, -1));
        }
        out.addAll(messageProblems(stored));
        return out;
    }

    /** The problems of the messages alone, whoever says them. */
    static List<Problem> messageProblems(JsonNode stored) {
        List<Problem> out = new ArrayList<>();
        JsonNode messages = stored.path("messages");
        boolean asks = false;
        for (JsonNode m : messages) {
            asks |= expectsReply(m);
        }
        if (!asks) {
            out.add(new Problem(ProblemCode.NO_REPLY, -1));
        }
        for (int i = 0; i < messages.size(); i++) {
            JsonNode m = messages.get(i);
            if (m.path("text").asText("").isEmpty() && !m.path("audioId").isTextual()) {
                out.add(new Problem(ProblemCode.EMPTY_MESSAGE, i));
            }
            JsonNode reply = m.path("reply");
            if ("OPTIONS".equals(reply.path("kind").asText())) {
                for (JsonNode o : reply.path("options")) {
                    if (o.asText("").isEmpty()) {
                        out.add(new Problem(ProblemCode.OPTIONS, i));
                        break;
                    }
                }
                if (!reply.path("correct").isInt()) {
                    out.add(new Problem(ProblemCode.CORRECT, i));
                }
            } else if ("TEXT".equals(reply.path("kind").asText()) && reply.path("answers").isEmpty()) {
                out.add(new Problem(ProblemCode.ANSWERS, i));
            }
        }
        return out;
    }

    public static boolean isPlayable(JsonNode stored) {
        return stored != null && problems(stored).isEmpty();
    }

    // ---- what visitors get ----------------------------------------------------------------------------

    /**
     * {@code {prompt, contact, hasAudio, opening}}: never a right reply, the explanation or a later message.
     *
     * @param view the content with the clips' versions ({@code PageBlock.viewContent()})
     */
    public static ObjectNode publicView(JsonNode view) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", view.path("prompt").asText(""));
        node.put("contact", view.path("contact").asText(""));
        putOpening(node, view);
        return node;
    }

    static void putOpening(ObjectNode node, JsonNode view) {
        node.put("hasAudio", !audioIds(view).isEmpty());
        node.set("opening", MAPPER.valueToTree(next(view, -1)));
    }

    /** The messages after {@code step}, up to and including the next one that expects a reply (−1: the opening). */
    public static List<JsonNode> next(JsonNode view, int step) {
        List<JsonNode> out = new ArrayList<>();
        JsonNode messages = view.path("messages");
        for (int i = step + 1; i < messages.size(); i++) {
            out.add(publicMessage(messages.get(i), i));
            if (expectsReply(messages.get(i))) {
                break;
            }
        }
        return out;
    }

    /** Whether nothing more is asked after {@code step}. */
    public static boolean endsAfter(JsonNode stored, int step) {
        JsonNode messages = stored.path("messages");
        for (int i = step + 1; i < messages.size(); i++) {
            if (expectsReply(messages.get(i))) {
                return false;
            }
        }
        return true;
    }

    private static ObjectNode publicMessage(JsonNode message, int step) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("step", step);
        if (message.path("audioId").isTextual()) {
            node.set("audioId", message.get("audioId"));
            node.put("audioVersion", message.path("audioVersion").asInt(1));
        } else {
            node.put("text", message.path("text").asText(""));
        }
        JsonNode reply = message.path("reply");
        if (!expectsReply(message)) {
            node.putNull("reply");
        } else {
            ObjectNode out = node.putObject("reply");
            out.put("kind", reply.path("kind").asText());
            if ("OPTIONS".equals(reply.path("kind").asText())) {
                out.set("options", reply.path("options"));
            }
        }
        return node;
    }

    // ---- answering ------------------------------------------------------------------------------------

    /** The reply expected at {@code step}, or null when there is no such message or it expects none. */
    public static JsonNode replyAt(JsonNode stored, int step) {
        JsonNode message = step < 0 ? null : stored.path("messages").get(step);
        return message != null && expectsReply(message) ? message.get("reply") : null;
    }

    /** Whether the learner's reply is right; one of the wrong sort for this step is a 422. */
    public static boolean isRight(JsonNode reply, Integer option, String answer) {
        if ("OPTIONS".equals(reply.path("kind").asText())) {
            if (option == null || option < 0 || option >= OPTIONS) {
                throw new IllegalArgumentException("Elige una de las respuestas.");
            }
            return reply.path("correct").isInt() && reply.path("correct").asInt() == option;
        }
        if (answer == null) {
            throw new IllegalArgumentException("Escribe tu respuesta.");
        }
        if (answer.length() > FillAnswerContent.MAX_TYPED_LENGTH) {
            return false;
        }
        String typed = FillAnswerContent.matchKey(answer);
        for (JsonNode accepted : reply.path("answers")) {
            if (!typed.isEmpty() && matches(typed, FillAnswerContent.matchKey(accepted.asText("")))) {
                return true;
            }
        }
        return false;
    }

    /**
     * The whole text; or, when the accepted reply ends in "…" ("Me llamo…"), that start and at least a letter more;
     * or, when it ends in "{país}" ("Soy de {país}"), that start and a country, with or without a full stop.
     */
    private static boolean matches(String typed, String accepted) {
        if (accepted.endsWith(COUNTRY)) {
            String before = accepted.substring(0, accepted.length() - COUNTRY.length());
            return Countries.follows(typed, before)
                    || typed.endsWith(".") && Countries.follows(typed.substring(0, typed.length() - 1), before);
        }
        String start = accepted.replaceFirst("\\s*(…|\\.{3})$", "");
        if (start.isEmpty() || start.equals(accepted)) {
            return typed.equals(accepted);
        }
        return typed.startsWith(start + " ")
                && typed.substring(start.length()).codePoints().anyMatch(Character::isLetter);
    }

    private static boolean expectsReply(JsonNode message) {
        return message.path("reply").isObject();
    }

    // ---- text -----------------------------------------------------------------------------------------

    private static String text(JsonNode content, String field, String label) {
        return clean(content.get(field), label);
    }

    /** Control characters removed, whitespace runs (line breaks too) collapsed to one space, trimmed. */
    private static String clean(JsonNode value, String label) {
        if (value == null || value.isNull()) {
            return "";
        }
        if (!value.isTextual()) {
            throw new IllegalArgumentException(label + " debe ser texto.");
        }
        return clean(value.asText());
    }

    static String clean(String raw) {
        return raw.replaceAll("\\s+", " ").replaceAll("\\p{Cntrl}", "").trim();
    }

    private static String limited(String text, int max, String label) {
        if (text.length() > max) {
            throw new IllegalArgumentException(label + " no puede superar los " + max + " caracteres.");
        }
        return text;
    }
}

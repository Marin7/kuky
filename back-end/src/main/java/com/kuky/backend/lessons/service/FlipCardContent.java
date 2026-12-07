package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.List;
import java.util.UUID;

/**
 * Whitelist normalizer for FLIP_CARD block content (spec 080). Rebuilds the content from scratch:
 * <pre>
 * {front: {kind:"ICON", icon, label} | {kind:"IMAGE", alt, label},
 *  back:  {kind:"TEXT", text}        | {kind:"IMAGE", alt},
 *  color, size}
 * </pre>
 * A side of kind IMAGE needs an {@code imageId}; the ids are returned next to the content (they are
 * stored in the block's {@code front_image_id}/{@code back_image_id} columns, never in the JSON).
 * All texts are plain: trimmed, control characters removed. Pure (no Spring).
 *
 * <p>The icon ids and limits are mirrored in {@code front-end/src/lib/pageBlocks.ts}
 * ({@code FLIP_CARD_ICONS}, {@code FLIP_CARD_*_MAX_LENGTH}) — keep them identical. Colours and sizes
 * are the button palette ({@link ButtonContent#COLORS}, {@link ButtonContent#SIZES}).
 */
public final class FlipCardContent {

    public static final List<String> ICONS = List.of(
            "info", "lightbulb", "question", "book", "star", "eye", "message", "search", "sparkles", "puzzle");
    public static final String DEFAULT_ICON = "lightbulb";
    public static final int MAX_LABEL_LENGTH = 60;
    public static final int MAX_TEXT_LENGTH = 120;
    public static final int MAX_ALT_LENGTH = 200;
    static final String DEFAULT_COLOR = "primary";
    static final String DEFAULT_SIZE = "MEDIUM";

    private static final String ICON = "ICON";
    private static final String IMAGE = "IMAGE";
    private static final String TEXT = "TEXT";

    private static final ObjectMapper MAPPER = new ObjectMapper();

    /** The normalized content plus the pictures it asks for (null = that side has no picture). */
    public record Normalized(JsonNode content, UUID frontImageId, UUID backImageId) {}

    private FlipCardContent() {}

    /**
     * @param allowEmptyText true only when the card is created: its back text may then be empty
     *                       (an incomplete card, hidden from visitors until the teacher fills it in)
     */
    public static Normalized normalize(JsonNode content, boolean allowEmptyText) {
        JsonNode front = content == null ? null : content.get("front");
        JsonNode back = content == null ? null : content.get("back");
        if (front == null || !front.isObject() || back == null || !back.isObject()) {
            throw new IllegalArgumentException("La tarjeta necesita un anverso y un reverso.");
        }
        ObjectNode node = MAPPER.createObjectNode();

        ObjectNode frontNode = node.putObject("front");
        String frontKind = kind(front, ICON, IMAGE, "Tipo de anverso no válido.");
        frontNode.put("kind", frontKind);
        UUID frontImageId = null;
        if (ICON.equals(frontKind)) {
            JsonNode icon = front.get("icon");
            String iconId = icon == null || icon.isNull() ? DEFAULT_ICON : icon.asText();
            if (!ICONS.contains(iconId)) {
                throw new IllegalArgumentException("Icono de tarjeta no válido.");
            }
            frontNode.put("icon", iconId);
        } else {
            frontImageId = imageId(front, "Falta la imagen del anverso.");
            frontNode.put("alt", plain(front.get("alt"), MAX_ALT_LENGTH, "La descripción de la imagen"));
        }
        frontNode.put("label", plain(front.get("label"), MAX_LABEL_LENGTH, "La etiqueta de la tarjeta"));

        ObjectNode backNode = node.putObject("back");
        String backKind = kind(back, TEXT, IMAGE, "Tipo de reverso no válido.");
        backNode.put("kind", backKind);
        UUID backImageId = null;
        if (TEXT.equals(backKind)) {
            String text = plain(back.get("text"), MAX_TEXT_LENGTH, "El texto del reverso");
            if (text.isEmpty() && !allowEmptyText) {
                throw new IllegalArgumentException("El reverso de la tarjeta no puede estar vacío.");
            }
            backNode.put("text", text);
        } else {
            backImageId = imageId(back, "Falta la imagen del reverso.");
            backNode.put("alt", plain(back.get("alt"), MAX_ALT_LENGTH, "La descripción de la imagen"));
        }

        node.put("color", oneOf(content.get("color"), ButtonContent.COLORS, DEFAULT_COLOR,
                "Color de tarjeta no válido."));
        node.put("size", oneOf(content.get("size"), ButtonContent.SIZES, DEFAULT_SIZE,
                "Tamaño de tarjeta no válido."));
        return new Normalized(node, frontImageId, backImageId);
    }

    /**
     * A card is complete — shown to visitors and gating Continuar — when its back has something to
     * show and a picture front has its picture. Only a freshly created card can be incomplete.
     */
    public static boolean isComplete(PageBlock block) {
        JsonNode content = block.content();
        String frontKind = content.path("front").path("kind").asText();
        String backKind = content.path("back").path("kind").asText();
        boolean frontOk = ICON.equals(frontKind) || (IMAGE.equals(frontKind) && block.frontImageId() != null);
        boolean backOk = TEXT.equals(backKind)
                ? !content.path("back").path("text").asText("").isBlank()
                : IMAGE.equals(backKind) && block.backImageId() != null;
        return frontOk && backOk;
    }

    private static String kind(JsonNode side, String a, String b, String message) {
        JsonNode value = side.get("kind");
        if (value == null || !value.isTextual() || !(a.equals(value.asText()) || b.equals(value.asText()))) {
            throw new IllegalArgumentException(message);
        }
        return value.asText();
    }

    private static UUID imageId(JsonNode side, String missingMessage) {
        JsonNode value = side.get("imageId");
        if (value == null || !value.isTextual() || value.asText().isBlank()) {
            throw new IllegalArgumentException(missingMessage);
        }
        try {
            return UUID.fromString(value.asText());
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("Imagen de tarjeta no válida.");
        }
    }

    /** Trimmed plain text with control characters removed (newlines become spaces). */
    private static String plain(JsonNode value, int max, String what) {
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
        if (text.length() > max) {
            throw new IllegalArgumentException(what + " no puede superar los " + max + " caracteres.");
        }
        return text;
    }

    private static String oneOf(JsonNode value, List<String> allowed, String fallback, String message) {
        if (value == null || value.isNull()) {
            return fallback;
        }
        if (!value.isTextual() || !allowed.contains(value.asText())) {
            throw new IllegalArgumentException(message);
        }
        return value.asText();
    }
}

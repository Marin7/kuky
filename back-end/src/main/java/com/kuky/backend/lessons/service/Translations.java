package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Optional Romanian/English translations of lesson page texts (spec 082). One shape for every owner:
 * <pre>{"ro": {field: value, …}, "en": {…}}</pre>
 * Spanish is always the original and never appears here. Rebuilt from a whitelist per owner: unknown
 * languages and fields are dropped; plain fields are trimmed and stripped of control characters, with the
 * same maximum length as the original; the text block's {@code doc} goes through
 * {@link RichTextDocument#normalize} (same safety rules, 1–10,000 visible characters). Empty values and
 * languages are dropped; nothing left → {@code null} (stored as SQL NULL). A translation of an empty
 * Spanish original is refused. Pure and stateless.
 *
 * <p>Block translations travel inside the request {@code content} as {@code translations} (read with
 * {@link #of}) and are stored in the block's own {@code translations} column; the per-type content
 * normalizers drop the key, so it never lands in {@code content}.
 *
 * <p>Mirrored by {@code front-end/src/lib/translations.ts} ({@code TRANSLATION_LANGUAGES}, the
 * per-field limits) — keep them identical.
 */
public final class Translations {

    public static final List<String> LANGUAGES = List.of("ro", "en");

    private static final JsonNodeFactory F = JsonNodeFactory.instance;
    private static final int MAX_DOC_LENGTH = 10_000;
    private static final Map<String, String> LANGUAGE_NAMES = Map.of("ro", "al rumano", "en", "al inglés");

    /** A plain or rich field an owner may translate. */
    public record Field(String key, int maxLength, boolean rich, boolean keepNewlines, String label) {}

    /** What carries translations, with its translatable fields. */
    public enum Owner {
        PAGE(List.of(
                new Field("title", 100, false, false, "del título"),
                new Field("description", 300, false, true, "de la descripción"))),
        TEXT(List.of(new Field("doc", MAX_DOC_LENGTH, true, false, "del texto"))),
        ACTIVITY(List.of(
                new Field("prompt", 300, false, false, "de la instrucción"),
                new Field("explanation", 300, false, false, "de la explicación"))),
        FLIP_CARD(List.of(
                new Field("label", FlipCardContent.MAX_LABEL_LENGTH, false, false, "de la etiqueta"),
                new Field("text", FlipCardContent.MAX_TEXT_LENGTH, false, false, "del reverso")));

        private final List<Field> fields;

        Owner(List<Field> fields) {
            this.fields = fields;
        }

        public List<Field> fields() {
            return fields;
        }
    }

    private Translations() {}

    /** The owner for a block type, or {@code null} when blocks of that type have nothing to translate. */
    public static Owner ownerOf(String blockType) {
        if (blockType == null) {
            return null;
        }
        return switch (blockType) {
            case "TEXT" -> Owner.TEXT;
            case "FLIP_CARD" -> Owner.FLIP_CARD;
            case "ACTIVITY", "FILL_ANSWER", "MULTI_BLANK", "MATCHING", "DRAG_DROP_LINKED" -> Owner.ACTIVITY;
            default -> null;
        };
    }

    /** The raw {@code translations} of a block request's content, or {@code null}. */
    public static JsonNode of(JsonNode content) {
        return content == null ? null : content.get("translations");
    }

    /**
     * The Spanish originals of a block's translatable fields, from its <b>normalized</b> content. A field
     * missing from the map counts as empty. TEXT is not covered here: its original is the content doc itself.
     */
    public static Map<String, String> originalsOf(String blockType, JsonNode content) {
        Map<String, String> originals = new LinkedHashMap<>();
        Owner owner = ownerOf(blockType);
        if (owner == Owner.ACTIVITY) {
            originals.put("prompt", content.path("prompt").asText(""));
            originals.put("explanation", content.path("explanation").asText(""));
        } else if (owner == Owner.FLIP_CARD) {
            originals.put("label", content.path("front").path("label").asText(""));
            if ("TEXT".equals(content.path("back").path("kind").asText())) {
                originals.put("text", content.path("back").path("text").asText(""));
            }
        }
        return originals;
    }

    /**
     * Rebuilds {@code raw} from the owner's whitelist.
     *
     * @param originals   the Spanish originals of the plain fields (missing or blank = empty)
     * @param originalDoc the Spanish document of a TEXT block (ignored for other owners)
     * @return the normalized translations, or {@code null} when none remain
     * @throws IllegalArgumentException a value is not text (or not a document), is too long, or
     *                                  translates an empty original (→ 422)
     */
    public static ObjectNode normalize(Owner owner, JsonNode raw, Map<String, String> originals,
                                       JsonNode originalDoc) {
        if (owner == null || raw == null || !raw.isObject()) {
            return null;
        }
        ObjectNode result = F.objectNode();
        for (String lang : LANGUAGES) {
            JsonNode values = raw.get(lang);
            if (values == null || !values.isObject()) {
                continue;
            }
            ObjectNode out = F.objectNode();
            for (Field field : owner.fields()) {
                JsonNode value = values.get(field.key());
                if (value == null || value.isNull()) {
                    continue;
                }
                if (field.rich()) {
                    rich(value, lang, field, originalDoc, out);
                } else {
                    plain(value, lang, field, originals, out);
                }
            }
            if (!out.isEmpty()) {
                result.set(lang, out);
            }
        }
        return result.isEmpty() ? null : result;
    }

    private static void plain(JsonNode value, String lang, Field field, Map<String, String> originals,
                              ObjectNode out) {
        if (!value.isTextual()) {
            throw new IllegalArgumentException("La traducción " + LANGUAGE_NAMES.get(lang) + " "
                    + field.label() + " debe ser texto.");
        }
        String text = clean(value.asText(), field.keepNewlines());
        if (text.isEmpty()) {
            return;
        }
        if (text.length() > field.maxLength()) {
            throw new IllegalArgumentException("La traducción " + LANGUAGE_NAMES.get(lang) + " "
                    + field.label() + " no puede superar los " + field.maxLength() + " caracteres.");
        }
        String original = originals == null ? null : originals.get(field.key());
        if (original == null || original.isBlank()) {
            throw emptyOriginal();
        }
        out.put(field.key(), text);
    }

    private static void rich(JsonNode value, String lang, Field field, JsonNode originalDoc, ObjectNode out) {
        if (!value.isObject()) {
            throw new IllegalArgumentException("La traducción " + LANGUAGE_NAMES.get(lang) + " "
                    + field.label() + " no es válida.");
        }
        ObjectNode doc = RichTextDocument.normalize(value);
        if (!RichTextDocument.hasVisibleText(doc)) {
            return;
        }
        if (RichTextDocument.visibleLength(doc) > field.maxLength()) {
            throw new IllegalArgumentException("La traducción " + LANGUAGE_NAMES.get(lang) + " "
                    + field.label() + " no puede superar los " + field.maxLength() + " caracteres.");
        }
        if (!RichTextDocument.hasVisibleText(originalDoc)) {
            throw emptyOriginal();
        }
        out.set(field.key(), doc);
    }

    /**
     * The translated explanations of an activity's stored translations (language → text), or {@code null}
     * when there are none. Sent only with the Spanish explanation (correct check or reveal).
     */
    public static Map<String, String> explanationsOf(JsonNode translations) {
        if (translations == null || !translations.isObject()) {
            return null;
        }
        Map<String, String> result = new LinkedHashMap<>();
        for (String lang : LANGUAGES) {
            JsonNode explanation = translations.path(lang).get("explanation");
            if (explanation != null && explanation.isTextual() && !explanation.asText().isEmpty()) {
                result.put(lang, explanation.asText());
            }
        }
        return result.isEmpty() ? null : result;
    }

    private static IllegalArgumentException emptyOriginal() {
        return new IllegalArgumentException("No se puede traducir un texto vacío.");
    }

    /** Control characters removed (line breaks kept only when allowed, else turned into spaces), trimmed. */
    private static String clean(String raw, boolean keepNewlines) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' && keepNewlines) {
                sb.append(c);
            } else if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(keepNewlines && c == '\r' ? "" : " ");
            } else if (!Character.isISOControl(c)) {
                sb.append(c);
            }
        }
        return sb.toString().trim();
    }
}

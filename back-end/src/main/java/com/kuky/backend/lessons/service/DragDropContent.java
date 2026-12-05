package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.learning.service.BlankPassageParser;
import com.kuky.backend.learning.service.DragDropStructureSupport;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Whitelist normalizer and matcher for DRAG_DROP block content:
 * {@code {prompt, bank:[{id,label}], blanks:[{correctBankIds}], explanation}} — homework's canonical
 * drag-and-drop shape. In the PICTURES layout every blank also carries a library picture
 * ({@code imageId}, {@code alt}), the text becomes an optional instruction and the number of blanks is
 * the number of pictures (there is no {@code ___} in the text). The visitor drags chips into the {@code ___} blanks of the prompt; a blank is
 * right when the chip placed in it is one of its accepted chips (matching is by chip id, never by
 * label). A block is playable once every blank has at least one accepted chip. Pure (no Spring).
 *
 * <p>The limits are mirrored in {@code front-end/src/lib/pageBlocks.ts} ({@code DRAG_DROP_*}) — keep
 * them identical.
 */
public final class DragDropContent {

    public static final int MAX_PROMPT_LENGTH = 500;
    public static final int MAX_BLANKS = 10;
    public static final int MAX_BANK_ITEMS = 30;
    public static final int MAX_LABEL_LENGTH = 40;
    public static final int MAX_ACCEPTED_PER_BLANK = 10;
    public static final int MAX_EXPLANATION_LENGTH = 300;
    public static final int MAX_ALT_LENGTH = 200;

    private static final Pattern CHIP_ID = Pattern.compile("[A-Za-z0-9_-]{1,64}");
    private static final ObjectMapper MAPPER = new ObjectMapper();

    private DragDropContent() {}

    /**
     * Returns exactly {@code {prompt, bank, blanks, explanation}}; anything invalid is a 422. With
     * {@code allowDraft} (the freshly created block only) an empty bank and blanks without accepted
     * chips are accepted — visitors cannot see such a block.
     */
    public static JsonNode normalize(JsonNode content, boolean allowDraft) {
        if (content == null || !content.isObject()) {
            throw new IllegalArgumentException("El contenido de la actividad no es válido.");
        }
        String prompt = clean(text(content, "prompt"));
        if (prompt.length() > MAX_PROMPT_LENGTH) {
            throw new IllegalArgumentException(
                    "El texto no puede superar los " + MAX_PROMPT_LENGTH + " caracteres.");
        }
        JsonNode blanksIn = content.get("blanks");
        int withPicture = 0;
        int totalIn = 0;
        if (blanksIn != null && blanksIn.isArray()) {
            for (JsonNode b : blanksIn) {
                totalIn++;
                if (b.isObject() && b.hasNonNull("imageId")) {
                    withPicture++;
                }
            }
        }
        if (withPicture > 0 && withPicture != totalIn) {
            throw new IllegalArgumentException("Todos los huecos deben llevar una imagen, o ninguno.");
        }
        boolean pictures = withPicture > 0;
        int blankCount;
        if (pictures) {
            blankCount = totalIn;
            if (blankCount > MAX_BLANKS) {
                throw new IllegalArgumentException(
                        "La actividad admite como máximo " + MAX_BLANKS + " imágenes.");
            }
        } else {
            if (prompt.isEmpty()) {
                throw new IllegalArgumentException("El texto no puede estar vacío.");
            }
            blankCount = BlankPassageParser.countBlanks(prompt);
            if (blankCount < 1) {
                throw new IllegalArgumentException("El texto necesita al menos un hueco (___).");
            }
            if (blankCount > MAX_BLANKS) {
                throw new IllegalArgumentException(
                        "El texto admite como máximo " + MAX_BLANKS + " huecos.");
            }
        }
        JsonNode rawExplanation = content.get("explanation");
        if (rawExplanation != null && !rawExplanation.isNull() && !rawExplanation.isTextual()) {
            throw new IllegalArgumentException("La explicación debe ser texto.");
        }
        String explanation = clean(text(content, "explanation"));
        if (explanation.length() > MAX_EXPLANATION_LENGTH) {
            throw new IllegalArgumentException(
                    "La explicación no puede superar los " + MAX_EXPLANATION_LENGTH + " caracteres.");
        }

        ArrayNode bank = MAPPER.createArrayNode();
        Set<String> ids = new HashSet<>();
        JsonNode rawBank = content.get("bank");
        if (rawBank != null && !rawBank.isNull()) {
            if (!rawBank.isArray()) {
                throw new IllegalArgumentException("Las fichas no son válidas.");
            }
            for (JsonNode item : rawBank) {
                if (!item.isObject() || !item.path("id").isTextual() || !item.path("label").isTextual()) {
                    throw new IllegalArgumentException("Una ficha no es válida.");
                }
                String id = item.path("id").asText();
                if (!CHIP_ID.matcher(id).matches()) {
                    throw new IllegalArgumentException("El identificador de una ficha no es válido.");
                }
                if (!ids.add(id)) {
                    throw new IllegalArgumentException("Hay fichas con el mismo identificador.");
                }
                String label = clean(item.path("label").asText());
                if (label.isEmpty()) {
                    throw new IllegalArgumentException("Una ficha no puede estar vacía.");
                }
                if (label.length() > MAX_LABEL_LENGTH) {
                    throw new IllegalArgumentException(
                            "Una ficha no puede superar los " + MAX_LABEL_LENGTH + " caracteres.");
                }
                ObjectNode chip = MAPPER.createObjectNode();
                chip.put("id", id);
                chip.put("label", label);
                bank.add(chip);
            }
        }
        if (bank.size() > MAX_BANK_ITEMS) {
            throw new IllegalArgumentException(
                    "El banco admite como máximo " + MAX_BANK_ITEMS + " fichas.");
        }
        if (bank.isEmpty() && !allowDraft) {
            throw new IllegalArgumentException("Añade al menos una ficha.");
        }

        JsonNode rawBlanks = content.get("blanks");
        if (rawBlanks == null || rawBlanks.isNull()) {
            if (!allowDraft) {
                throw new IllegalArgumentException("Indica las fichas correctas de cada hueco.");
            }
            rawBlanks = MAPPER.createArrayNode();
        }
        if (!rawBlanks.isArray()) {
            throw new IllegalArgumentException("Los huecos no son válidos.");
        }
        List<JsonNode> rawList = new ArrayList<>();
        rawBlanks.forEach(rawList::add);
        if (rawList.size() != blankCount && !(allowDraft && rawList.isEmpty())) {
            throw new IllegalArgumentException(
                    "El número de huecos no coincide con el texto.");
        }
        ArrayNode blanks = MAPPER.createArrayNode();
        for (int i = 0; i < blankCount; i++) {
            ArrayNode accepted = MAPPER.createArrayNode();
            if (i < rawList.size()) {
                JsonNode rawIds = rawList.get(i).path("correctBankIds");
                if (!rawList.get(i).isObject() || (!rawIds.isArray() && !rawIds.isMissingNode())) {
                    throw new IllegalArgumentException("Los huecos no son válidos.");
                }
                Set<String> seen = new HashSet<>();
                for (JsonNode idNode : rawIds) {
                    if (!idNode.isTextual() || !ids.contains(idNode.asText())) {
                        throw new IllegalArgumentException(
                                "Una ficha correcta debe ser una ficha del banco.");
                    }
                    if (!seen.add(idNode.asText())) {
                        throw new IllegalArgumentException("Una ficha correcta está repetida en un hueco.");
                    }
                    accepted.add(idNode.asText());
                }
            }
            if (accepted.size() > MAX_ACCEPTED_PER_BLANK) {
                throw new IllegalArgumentException(
                        "Un hueco admite como máximo " + MAX_ACCEPTED_PER_BLANK + " fichas correctas.");
            }
            if (accepted.isEmpty() && !allowDraft) {
                throw new IllegalArgumentException("Cada hueco necesita al menos una ficha correcta.");
            }
            ObjectNode blank = MAPPER.createObjectNode();
            blank.set("correctBankIds", accepted);
            if (pictures) {
                JsonNode raw = rawList.get(i);
                if (!raw.path("imageId").isTextual()) {
                    throw new IllegalArgumentException("La imagen de un hueco no es válida.");
                }
                UUID imageId;
                try {
                    imageId = UUID.fromString(raw.path("imageId").asText());
                } catch (IllegalArgumentException e) {
                    throw new IllegalArgumentException("La imagen de un hueco no es válida.");
                }
                JsonNode rawAlt = raw.get("alt");
                if (rawAlt != null && !rawAlt.isNull() && !rawAlt.isTextual()) {
                    throw new IllegalArgumentException("La descripción de la imagen debe ser texto.");
                }
                String alt = clean(text(raw, "alt"));
                if (alt.length() > MAX_ALT_LENGTH) {
                    throw new IllegalArgumentException(
                            "La descripción de la imagen no puede superar los " + MAX_ALT_LENGTH + " caracteres.");
                }
                blank.put("imageId", imageId.toString());
                blank.put("alt", alt);
            }
            blanks.add(blank);
        }

        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", prompt);
        node.set("bank", bank);
        node.set("blanks", blanks);
        node.put("explanation", explanation);
        return node;
    }

    /** Visitors can play it once every blank has at least one accepted chip from the bank. */
    public static boolean isPlayable(JsonNode stored) {
        if (stored == null || !stored.isObject()) {
            return false;
        }
        int blankCount = blankCount(stored);
        JsonNode blanks = stored.path("blanks");
        JsonNode bank = stored.path("bank");
        if (blankCount < 1 || !blanks.isArray() || blanks.size() != blankCount || !bank.isArray()) {
            return false;
        }
        Set<String> ids = new HashSet<>();
        bank.forEach(item -> ids.add(item.path("id").asText("")));
        for (JsonNode blank : blanks) {
            JsonNode accepted = blank.path("correctBankIds");
            if (!accepted.isArray() || accepted.isEmpty()) {
                return false;
            }
            for (JsonNode id : accepted) {
                if (!ids.contains(id.asText(""))) {
                    return false;
                }
            }
        }
        return true;
    }

    /** Number of blanks in the stored prompt. */
    public static int blankCount(JsonNode stored) {
        if (isPictures(stored)) {
            return stored.path("blanks").size();
        }
        return BlankPassageParser.countBlanks(stored.path("prompt").asText(""));
    }

    /** The PICTURES layout: every blank carries a library picture. */
    public static boolean isPictures(JsonNode stored) {
        JsonNode blanks = stored == null ? null : stored.path("blanks");
        if (blanks == null || !blanks.isArray() || blanks.isEmpty()) {
            return false;
        }
        for (JsonNode blank : blanks) {
            if (!blank.path("imageId").isTextual()) {
                return false;
            }
        }
        return true;
    }

    /** The library images the blanks use (empty in the text layout). */
    public static List<UUID> imageIds(JsonNode stored) {
        List<UUID> ids = new ArrayList<>();
        if (isPictures(stored)) {
            for (JsonNode blank : stored.path("blanks")) {
                ids.add(UUID.fromString(blank.path("imageId").asText()));
            }
        }
        return ids;
    }

    /**
     * Adds {@code version} to each entry of {@code pictures} (the URL of a library image carries its
     * version) in a view built by {@link #publicView} or an admin content copy; a no-op in the text
     * layout. Returns {@code view}.
     */
    public static JsonNode withPictures(JsonNode stored, ObjectNode view, Map<UUID, Integer> versions) {
        if (!isPictures(stored)) {
            return view;
        }
        ArrayNode pictures = view.putArray("pictures");
        for (JsonNode blank : stored.path("blanks")) {
            UUID id = UUID.fromString(blank.path("imageId").asText());
            ObjectNode p = pictures.addObject();
            p.put("imageId", id.toString());
            p.put("alt", blank.path("alt").asText(""));
            p.put("version", versions.getOrDefault(id, 1));
        }
        return view;
    }

    /** Some chip is accepted by two or more blanks, so chips stay available after being placed. */
    public static boolean bankReusable(JsonNode stored) {
        return DragDropStructureSupport.isBankReusable(DragDropStructureSupport.resolve(stored));
    }

    /**
     * Whether {@code placements} (one chip id or {@code null} per blank, in blank order) is right:
     * every blank holds one of its accepted chips. A wrong length, an empty blank or an unknown chip
     * id is simply wrong.
     */
    public static boolean matches(JsonNode stored, List<String> placements) {
        int blankCount = blankCount(stored);
        JsonNode blanks = stored.path("blanks");
        if (placements == null || placements.size() != blankCount || blanks.size() != blankCount) {
            return false;
        }
        for (int i = 0; i < blankCount; i++) {
            String placed = placements.get(i);
            if (placed == null || !containsId(blanks.get(i).path("correctBankIds"), placed)) {
                return false;
            }
        }
        return true;
    }

    /** The stored explanation, or {@code ""}. */
    public static String explanation(JsonNode stored) {
        return stored.path("explanation").asText("");
    }

    /**
     * What visitors get: {@code {prompt, bank:[{id,label}], bankReusable}}. Built from scratch — the
     * accepted chips ({@code blanks}) and the explanation never leave the server.
     */
    public static JsonNode publicView(JsonNode stored) {
        ObjectNode node = MAPPER.createObjectNode();
        node.put("prompt", stored.path("prompt").asText(""));
        ArrayNode bank = node.putArray("bank");
        for (JsonNode item : stored.path("bank")) {
            ObjectNode chip = bank.addObject();
            chip.put("id", item.path("id").asText(""));
            chip.put("label", item.path("label").asText(""));
        }
        node.put("bankReusable", bankReusable(stored));
        // Picture layout: the blank count comes from the pictures; their versions are added by
        // withPictures (a repository lookup), here only the shape is reserved.
        return node;
    }

    private static boolean containsId(JsonNode ids, String id) {
        for (JsonNode candidate : ids) {
            if (id.equals(candidate.asText(null))) {
                return true;
            }
        }
        return false;
    }

    private static String text(JsonNode content, String field) {
        JsonNode value = content == null ? null : content.get(field);
        return value == null || !value.isTextual() ? "" : value.asText();
    }

    /** Control characters removed ({@code \n \r \t} become spaces), then trimmed. */
    private static String clean(String raw) {
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c == '\n' || c == '\r' || c == '\t') {
                sb.append(' ');
            } else if (!Character.isISOControl(c)) {
                sb.append(c);
            }
        }
        return sb.toString().trim();
    }
}

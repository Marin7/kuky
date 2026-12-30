package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.core.JsonLocation;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.databind.node.TextNode;
import com.kuky.backend.lessons.dto.ImportProblem;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.exception.GroupFullException;
import com.kuky.backend.lessons.model.PageBlock;

import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Random;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Spec 090: reads one pasted {@code kuky-activity} (version 1) document and turns it into a plan of the blocks
 * and the activity to create, or into the list of every problem found, each with its location.
 *
 * <p>Pure: no database. It never re-implements a content rule — every block and the activity go through
 * their existing normalizer, and playability through the kind's existing rule over in-memory stand-ins, with
 * the exception message turned into a problem at the right path. References in the document are local names
 * only; a real block id is just an unknown name, so a document can never reach existing blocks.
 */
public final class ActivityImport {

    public static final String FORMAT = "kuky-activity";
    public static final int VERSION = 1;
    public static final int MAX_TEXT_LENGTH = 200_000;
    public static final int MAX_PROBLEMS = 50;
    public static final int MAX_ID_LENGTH = 40;
    /** The name the explicit layout uses for the activity block itself. */
    public static final String ACTIVITY_NAME = "activity";

    /** Import kinds → stored block types, in the order the instructions list them. */
    public static final Map<String, String> KINDS;

    static {
        Map<String, String> kinds = new LinkedHashMap<>();
        kinds.put("QUESTION", "ACTIVITY");
        kinds.put("FILL_ANSWER", "FILL_ANSWER");
        kinds.put("MULTI_BLANK", "MULTI_BLANK");
        kinds.put("DRAG_DROP", "DRAG_DROP_LINKED");
        kinds.put("MATCHING", "MATCHING");
        kinds.put("SORT", "SORT");
        kinds.put("CLASSIFY", "CLASSIFY");
        kinds.put("FIND_ERRORS", "FIND_ERRORS");
        kinds.put("CHAT", "CHAT");
        kinds.put("SCENE", "SCENE");
        KINDS = Collections.unmodifiableMap(kinds);
    }

    private static final ObjectMapper MAPPER = new ObjectMapper();
    private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{1," + MAX_ID_LENGTH + "}");
    private static final Pattern FENCE = Pattern.compile("^```[A-Za-z0-9_-]*\\s*\\n([\\s\\S]*?)\\n?```$");
    private static final Set<String> BLOCK_TYPES = Set.of("BUTTON", "TEXT", "TEXT_INPUT", "GROUP");
    private static final Set<String> ITEM = Set.of("BUTTON", "TEXT");
    private static final Set<String> BUTTON = Set.of("BUTTON");
    private static final Set<String> INPUT = Set.of("TEXT_INPUT");
    private static final Set<String> GROUP = Set.of("GROUP");

    private ActivityImport() {}

    /** A block to create; {@code parentId} is a provisional group id for a category title, else null. */
    public record PlannedBlock(UUID id, String type, JsonNode content, UUID parentId) {}

    /**
     * Everything to create, with provisional ids: the blocks in creation order (category groups, their titles,
     * then the rest), the activity, and the arrangement of the new top-level rows and of each new group.
     */
    public record Plan(List<PlannedBlock> blocks, String activityType, UUID activityId, JsonNode activityContent,
                       List<List<UUID>> rows, Map<UUID, List<List<UUID>>> groups) {

        public int blockCount() {
            return blocks.size() + 1;
        }

        /** The activity's stored content with every provisional id replaced by the real one. */
        public JsonNode activityContent(Map<UUID, UUID> realIds) {
            Map<String, String> byText = new HashMap<>();
            realIds.forEach((k, v) -> byText.put(k.toString(), v.toString()));
            return replaceIds(activityContent.deepCopy(), byText);
        }
    }

    /** The plan (null when there are problems), the problems, and how many blocks the document creates. */
    public record Result(Plan plan, List<ImportProblem> problems, int blockCount) {
        public boolean ok() {
            return problems.isEmpty();
        }
    }

    /** One parsed block of the document. */
    private record Local(String name, int index, String type, UUID id, JsonNode content, UUID titleId,
                         JsonNode titleContent) {}

    private static final class Problems {
        final List<ImportProblem> list = new ArrayList<>();

        void add(String path, String message) {
            if (list.size() < MAX_PROBLEMS) {
                list.add(new ImportProblem(path, message));
            }
        }

        boolean any() {
            return !list.isEmpty();
        }
    }

    /** Collects the references of the activity while its fields are read. */
    private static final class Refs {
        final Map<String, Local> blocks;
        final Problems problems;
        /** Local names already given a role in the activity. */
        final Set<String> used = new HashSet<>();

        Refs(Map<String, Local> blocks, Problems problems) {
            this.blocks = blocks;
            this.problems = problems;
        }

        /** Gives {@code node} (a local name) a role; null and a problem when it cannot have it. */
        UUID assign(JsonNode node, String path, Set<String> types, String role) {
            Local b = resolve(node, path);
            if (b == null) {
                return null;
            }
            if (!types.contains(b.type())) {
                problems.add(path, "«" + b.name() + "» debe ser " + role + ".");
                return null;
            }
            if (!used.add(b.name())) {
                problems.add(path, "«" + b.name() + "» ya se usa en la actividad: cada bloque solo puede aparecer una vez.");
                return null;
            }
            return b.id();
        }

        /** Refers again to a block that already has a role among {@code allowed}. */
        UUID lookup(JsonNode node, String path, Map<UUID, String> allowed, String where) {
            Local b = resolve(node, path);
            if (b == null) {
                return null;
            }
            if (!allowed.containsKey(b.id())) {
                problems.add(path, "«" + b.name() + "» no está en " + where + ".");
                return null;
            }
            return b.id();
        }

        private Local resolve(JsonNode node, String path) {
            if (node == null || node.isNull()) {
                problems.add(path, "Falta el nombre de un bloque.");
                return null;
            }
            if (!node.isTextual()) {
                problems.add(path, "Debe ser el nombre (texto) de un bloque de «blocks».");
                return null;
            }
            Local b = blocks.get(node.asText());
            if (b == null) {
                problems.add(path, "«" + node.asText() + "» no es un bloque del documento.");
            }
            return b;
        }
    }

    /** The activity read from the document: its content (stored shape, provisional ids) and its roles in order. */
    private record Activity(ObjectNode content, List<UUID> first, List<UUID> second, List<List<UUID>> ownRows) {}

    // ---- entry point --------------------------------------------------------------------------------

    public static Result parse(String text) {
        Problems p = new Problems();
        String body = stripFence(text == null ? "" : text.strip());
        if (body.isEmpty()) {
            p.add("$", "Pega el JSON de la actividad.");
            return new Result(null, p.list, 0);
        }
        if (body.length() > MAX_TEXT_LENGTH) {
            p.add("$", "El texto no puede superar los " + MAX_TEXT_LENGTH + " caracteres.");
            return new Result(null, p.list, 0);
        }
        JsonNode root;
        try {
            root = MAPPER.readTree(body);
        } catch (JsonProcessingException e) {
            JsonLocation at = e.getLocation();
            p.add(at == null ? "$" : "línea " + at.getLineNr() + ", columna " + at.getColumnNr(),
                    "El texto no es JSON válido.");
            return new Result(null, p.list, 0);
        }
        if (root == null || root.isMissingNode()) {
            p.add("$", "Pega el JSON de la actividad.");
            return new Result(null, p.list, 0);
        }
        if (root.isArray() || root.has("activities")) {
            p.add("$", "Pega una sola actividad cada vez.");
            return new Result(null, p.list, 0);
        }
        if (!root.isObject()) {
            p.add("$", "El documento debe ser un objeto JSON con una actividad.");
            return new Result(null, p.list, 0);
        }

        readHeader(root, p);
        String kind = readKind(root, p);
        // Specs 098, 099: a conversation has no blocks, so only it may leave the list out.
        boolean noBlocks = ChatContent.isConversation(kind) && (root.get("blocks") == null || root.get("blocks").isNull());
        Map<String, Local> blocks = noBlocks ? Map.of() : readBlocks(root.get("blocks"), p);
        int blockCount = 1;
        for (Local b : blocks.values()) {
            blockCount += b.titleId() == null ? 1 : 2;
        }
        if (kind == null) {
            return new Result(null, p.list, blockCount);
        }

        String type = KINDS.get(kind);
        Refs refs = new Refs(blocks, p);
        Activity activity = readActivity(kind, root, refs);
        List<Local> context = new ArrayList<>();
        for (Local b : blocks.values()) {
            if (refs.used.contains(b.name())) {
                continue;
            }
            String path = "blocks[" + b.index() + "]";
            switch (b.type()) {
                case "TEXT" -> context.add(b);
                case "GROUP" -> p.add(path, "«" + b.name()
                        + "» es un grupo: los grupos solo pueden ser categorías de una actividad de clasificar.");
                default -> p.add(path, "«" + b.name() + "» no forma parte de la actividad.");
            }
        }

        UUID activityId = UUID.randomUUID();
        JsonNode normalized = null;
        if (!p.any()) {
            try {
                normalized = normalizeActivity(type, activity.content());
            } catch (IllegalArgumentException | ActivityFullException e) {
                p.add(ACTIVITY_NAME, e.getMessage());
            }
        }
        List<PageBlock> standIns = standIns(blocks, null);
        if (normalized != null) {
            requirePlayable(type, normalized, standIns, activity, p);
        }

        // Category groups → [[their title]] (or no children); nothing else ever goes in a group.
        Map<UUID, List<List<UUID>>> groups = new LinkedHashMap<>();
        for (Local b : blocks.values()) {
            if ("GROUP".equals(b.type())) {
                groups.put(b.id(), b.titleId() == null ? List.of() : List.of(List.of(b.titleId())));
            }
        }

        List<List<UUID>> rows;
        JsonNode layout = root.get("layout");
        if (layout != null && !layout.isNull()) {
            rows = readLayout(layout, blocks, activityId, p);
        } else {
            for (Local b : context) {
                p.add("blocks[" + b.index() + "]", "«" + b.name() + "» no forma parte de la actividad"
                        + " (un texto suelto solo se admite con filas explícitas en «layout», como parte de una frase).");
            }
            rows = defaultRows(type, activityId, activity, body.hashCode());
        }
        if (rows != null && !p.any()) {
            Map<UUID, String> typeById = new HashMap<>();
            for (Local b : blocks.values()) {
                typeById.put(b.id(), b.type());
                if (b.titleId() != null) {
                    typeById.put(b.titleId(), "TEXT");
                }
            }
            typeById.put(activityId, type);
            try {
                PageLayout.validate(rows, groups, typeById);
            } catch (IllegalArgumentException | GroupFullException e) {
                p.add("layout", e.getMessage());
            }
        }
        if (p.any()) {
            return new Result(null, p.list, blockCount);
        }

        List<PlannedBlock> planned = new ArrayList<>();
        for (Local b : blocks.values()) {
            if ("GROUP".equals(b.type())) {
                planned.add(new PlannedBlock(b.id(), "GROUP", b.content(), null));
            }
        }
        for (Local b : blocks.values()) {
            if (b.titleId() != null) {
                planned.add(new PlannedBlock(b.titleId(), "TEXT", b.titleContent(), b.id()));
            }
        }
        for (Local b : blocks.values()) {
            if (!"GROUP".equals(b.type())) {
                planned.add(new PlannedBlock(b.id(), b.type(), b.content(), null));
            }
        }
        Plan plan = new Plan(planned, type, activityId, normalized, rows, groups);
        return new Result(plan, p.list, plan.blockCount());
    }

    // ---- document parts -----------------------------------------------------------------------------

    /** Removes one surrounding Markdown code fence (```json … ```), as chat answers often have. */
    static String stripFence(String text) {
        var m = FENCE.matcher(text);
        return m.matches() ? m.group(1).strip() : text;
    }

    private static void readHeader(JsonNode root, Problems p) {
        JsonNode format = root.get("format");
        if (format != null && !format.isNull() && !(format.isTextual() && FORMAT.equals(format.asText()))) {
            p.add("format", "El formato debe ser \"" + FORMAT + "\".");
        }
        JsonNode version = root.get("version");
        if (version == null || version.isNull()) {
            p.add("version", "Falta la versión del formato (debe ser " + VERSION + ").");
        } else if (!version.isIntegralNumber() || version.asInt() != VERSION) {
            p.add("version", "Versión no compatible (se admite la " + VERSION + ").");
        }
    }

    private static String readKind(JsonNode root, Problems p) {
        JsonNode kind = root.get("kind");
        String value = kind != null && kind.isTextual() ? kind.asText().trim().toUpperCase(Locale.ROOT) : null;
        if (value == null || !KINDS.containsKey(value)) {
            p.add("kind", "Tipo de actividad no válido: debe ser uno de " + String.join(", ", KINDS.keySet()) + ".");
            return null;
        }
        return value;
    }

    private static Map<String, Local> readBlocks(JsonNode raw, Problems p) {
        Map<String, Local> out = new LinkedHashMap<>();
        if (raw == null || raw.isNull()) {
            p.add("blocks", "Falta la lista de bloques («blocks»).");
            return out;
        }
        if (!raw.isArray()) {
            p.add("blocks", "«blocks» debe ser una lista.");
            return out;
        }
        for (int i = 0; i < raw.size(); i++) {
            JsonNode n = raw.get(i);
            String path = "blocks[" + i + "]";
            if (!n.isObject()) {
                p.add(path, "Cada bloque debe ser un objeto.");
                continue;
            }
            JsonNode rawId = n.get("id");
            String name = rawId != null && rawId.isTextual() ? rawId.asText() : null;
            if (name == null || !ID.matcher(name).matches()) {
                p.add(path + ".id", "El nombre del bloque debe tener de 1 a " + MAX_ID_LENGTH
                        + " letras, números, «-» o «_».");
                continue;
            }
            if (ACTIVITY_NAME.equals(name)) {
                p.add(path + ".id", "«" + ACTIVITY_NAME + "» está reservado para la actividad.");
                continue;
            }
            if (out.containsKey(name)) {
                p.add(path + ".id", "El nombre «" + name + "» está repetido.");
                continue;
            }
            JsonNode rawType = n.get("type");
            String type = rawType != null && rawType.isTextual()
                    ? rawType.asText().trim().toUpperCase(Locale.ROOT) : null;
            if (type == null || !BLOCK_TYPES.contains(type)) {
                p.add(path + ".type", "Tipo de bloque no válido: debe ser BUTTON, TEXT, TEXT_INPUT o GROUP.");
                continue;
            }
            try {
                JsonNode content;
                UUID titleId = null;
                JsonNode titleContent = null;
                switch (type) {
                    case "BUTTON" -> {
                        ObjectNode c = MAPPER.createObjectNode();
                        c.set("label", n.get("label"));
                        c.set("color", orDefault(n.get("color"), "primary"));
                        c.set("size", orDefault(n.get("size"), "MEDIUM"));
                        content = ButtonContent.normalize(c);
                    }
                    case "TEXT" -> content = plainText(n.get("text"), "text");
                    case "TEXT_INPUT" -> {
                        ObjectNode c = MAPPER.createObjectNode();
                        JsonNode label = n.get("label");
                        if (label != null && !label.isNull() && !label.isTextual()) {
                            throw new IllegalArgumentException("La etiqueta del cuadro de texto debe ser texto.");
                        }
                        c.set("label", label);
                        content = TextInputContent.normalize(c);
                    }
                    default -> {
                        content = MAPPER.createObjectNode();
                        JsonNode title = n.get("title");
                        if (title != null && !title.isNull()) {
                            titleContent = plainText(title, "title");
                            titleId = UUID.randomUUID();
                        }
                    }
                }
                out.put(name, new Local(name, i, type, UUID.randomUUID(), content, titleId, titleContent));
            } catch (IllegalArgumentException e) {
                p.add(path, e.getMessage());
                // Still known by name, so references to it are not reported a second time.
                out.put(name, new Local(name, i, type, UUID.randomUUID(), MAPPER.createObjectNode(), null, null));
            }
        }
        return out;
    }

    private static JsonNode orDefault(JsonNode value, String fallback) {
        return value == null || value.isNull() ? TextNode.valueOf(fallback) : value;
    }

    /** Plain text → a rich-text document (one paragraph per line); nothing is read as formatting. */
    static JsonNode plainText(JsonNode value, String field) {
        if (value == null || value.isNull() || !value.isTextual()) {
            throw new IllegalArgumentException("Falta el texto («" + field + "»).");
        }
        String[] lines = value.asText().replace("\r\n", "\n").replace('\r', '\n').strip().split("\n", -1);
        ObjectNode doc = MAPPER.createObjectNode();
        doc.put("type", "doc");
        ArrayNode content = doc.putArray("content");
        for (String line : lines) {
            ObjectNode paragraph = content.addObject();
            paragraph.put("type", "paragraph");
            if (!line.isBlank()) {
                ObjectNode t = paragraph.putArray("content").addObject();
                t.put("type", "text");
                t.put("text", line);
            }
        }
        JsonNode normalized = RichTextDocument.normalize(doc);
        if (!RichTextDocument.hasVisibleText(normalized)) {
            throw new IllegalArgumentException("El texto no puede estar vacío.");
        }
        if (RichTextDocument.visibleLength(normalized) > PageBlockService.MAX_TEXT_LENGTH) {
            throw new IllegalArgumentException(
                    "El texto no puede superar los " + PageBlockService.MAX_TEXT_LENGTH + " caracteres.");
        }
        return normalized;
    }

    // ---- the activity's own fields (one reader per kind) ----------------------------------------------

    private static Activity readActivity(String kind, JsonNode root, Refs refs) {
        ObjectNode c = MAPPER.createObjectNode();
        c.set("prompt", root.get("prompt"));
        c.set("explanation", root.get("explanation"));
        List<UUID> first = new ArrayList<>();
        List<UUID> second = new ArrayList<>();
        List<List<UUID>> own = new ArrayList<>();
        Problems p = refs.problems;
        switch (kind) {
            case "QUESTION" -> {
                Map<UUID, String> answers = assignAll(root, "answers", BUTTON, "un botón (BUTTON)", refs, first);
                ArrayNode ids = c.putArray("answerIds");
                first.forEach(id -> ids.add(id.toString()));
                JsonNode correct = root.get("correct");
                if (correct == null || correct.isNull()) {
                    p.add("correct", "Falta la respuesta correcta («correct»).");
                } else {
                    UUID id = refs.lookup(correct, "correct", answers, "«answers»");
                    c.put("correctButtonId", id == null ? null : id.toString());
                }
            }
            case "FILL_ANSWER" -> {
                UUID input = refs.assign(required(root, "input", p), "input", INPUT, "un cuadro de texto (TEXT_INPUT)");
                if (input != null) {
                    first.add(input);
                    own.add(List.of(input));
                    c.put("inputId", input.toString());
                }
                c.set("answers", root.get("accepted"));
                if (root.get("accepted") == null) {
                    p.add("accepted", "Faltan las respuestas aceptadas («accepted»).");
                }
            }
            case "MULTI_BLANK" -> {
                ArrayNode blanks = c.putArray("blanks");
                forEach(root, "blanks", p, (n, path) -> {
                    if (!n.isObject()) {
                        p.add(path, "Cada hueco debe ser un objeto {input, accepted}.");
                        return;
                    }
                    UUID input = refs.assign(n.get("input"), path + ".input", INPUT, "un cuadro de texto (TEXT_INPUT)");
                    if (n.get("accepted") == null) {
                        p.add(path + ".accepted", "Faltan las respuestas aceptadas del hueco.");
                    }
                    if (input != null) {
                        first.add(input);
                        own.add(List.of(input));
                        ObjectNode blank = blanks.addObject();
                        blank.put("inputId", input.toString());
                        blank.set("acceptedAnswers", n.get("accepted"));
                    }
                });
            }
            case "DRAG_DROP" -> {
                Map<UUID, String> items = assignAll(root, "items", BUTTON, "un botón (BUTTON)", refs, first);
                ArrayNode ids = c.putArray("itemIds");
                first.forEach(id -> ids.add(id.toString()));
                ArrayNode targets = c.putArray("targets");
                List<UUID> onlyChoice = new ArrayList<>();
                forEach(root, "targets", p, (n, path) -> {
                    if (!n.isObject()) {
                        p.add(path, "Cada destino debe ser un objeto {input, accepts}.");
                        return;
                    }
                    UUID input = refs.assign(n.get("input"), path + ".input", INPUT, "un cuadro de texto (TEXT_INPUT)");
                    ArrayNode accepted = MAPPER.createArrayNode();
                    List<UUID> acceptedIds = new ArrayList<>();
                    forEach(n, "accepts", p, path + ".accepts", (a, aPath) -> {
                        UUID id = refs.lookup(a, aPath, items, "«items»");
                        if (id != null) {
                            accepted.add(id.toString());
                            acceptedIds.add(id);
                        }
                    });
                    if (input != null) {
                        second.add(input);
                        own.add(List.of(input));
                        ObjectNode t = targets.addObject();
                        t.put("id", input.toString());
                        t.set("acceptedIds", accepted);
                        if (acceptedIds.size() == 1) {
                            if (onlyChoice.contains(acceptedIds.get(0))) {
                                p.add(path + ".accepts", "Dos destinos solo aceptan el mismo elemento:"
                                        + " como cada elemento se coloca una sola vez, la actividad no se podría resolver.");
                            }
                            onlyChoice.add(acceptedIds.get(0));
                        }
                    }
                });
            }
            case "MATCHING" -> {
                Map<UUID, String> left = assignAll(root, "left", ITEM, "un botón o un texto", refs, first);
                Map<UUID, String> right = assignAll(root, "right", ITEM, "un botón o un texto", refs, second);
                ArrayNode l = c.putArray("leftIds");
                first.forEach(id -> l.add(id.toString()));
                ArrayNode r = c.putArray("rightIds");
                second.forEach(id -> r.add(id.toString()));
                ArrayNode pairs = c.putArray("pairs");
                forEach(root, "pairs", p, (n, path) -> {
                    JsonNode a = n.isArray() && n.size() == 2 ? n.get(0) : n.isObject() ? n.get("left") : null;
                    JsonNode b = n.isArray() && n.size() == 2 ? n.get(1) : n.isObject() ? n.get("right") : null;
                    if (a == null || b == null) {
                        p.add(path, "Cada pareja debe ser [izquierda, derecha].");
                        return;
                    }
                    UUID li = refs.lookup(a, path + "[0]", left, "«left»");
                    UUID ri = refs.lookup(b, path + "[1]", right, "«right»");
                    if (li != null && ri != null) {
                        ObjectNode pair = pairs.addObject();
                        pair.put("leftId", li.toString());
                        pair.put("rightId", ri.toString());
                    }
                });
            }
            case "SORT" -> {
                assignAll(root, "order", ITEM, "un botón o un texto", refs, first);
                ArrayNode ids = c.putArray("itemIds");
                first.forEach(id -> ids.add(id.toString()));
            }
            case "CLASSIFY" -> {
                Map<UUID, String> categories = assignAll(root, "categories", GROUP, "un grupo (GROUP)", refs, first);
                ArrayNode cats = c.putArray("categoryIds");
                first.forEach(id -> cats.add(id.toString()));
                ArrayNode items = c.putArray("items");
                forEach(root, "items", p, (n, path) -> {
                    if (!n.isObject()) {
                        p.add(path, "Cada elemento debe ser un objeto {block, category}.");
                        return;
                    }
                    UUID id = refs.assign(n.get("block"), path + ".block", ITEM, "un botón o un texto");
                    UUID category = refs.lookup(n.get("category"), path + ".category", categories, "«categories»");
                    if (id != null) {
                        second.add(id);
                        ObjectNode item = items.addObject();
                        item.put("id", id.toString());
                        item.put("categoryId", category == null ? null : category.toString());
                    }
                });
            }
            case "FIND_ERRORS" -> {
                ArrayNode items = c.putArray("items");
                forEach(root, "items", p, (n, path) -> {
                    if (!n.isObject()) {
                        p.add(path, "Cada elemento debe ser un objeto {block, wrong, correction}.");
                        return;
                    }
                    UUID id = refs.assign(n.get("block"), path + ".block", ITEM, "un botón o un texto");
                    if (id != null) {
                        first.add(id);
                        ObjectNode item = items.addObject();
                        item.put("id", id.toString());
                        item.set("wrong", n.get("wrong"));
                        JsonNode correction = n.get("correction");
                        boolean empty = correction == null || correction.isNull()
                                || (correction.isTextual() && correction.asText().isBlank());
                        if (!empty) {
                            item.set("correction", correction);
                        }
                    }
                });
            }
            case "CHAT" -> {
                c.set("contact", root.get("contact"));
                if (isBlank(root.get("contact"))) {
                    p.add("contact", "Falta el nombre del contacto («contact»).");
                }
                ArrayNode messages = c.putArray("messages");
                forEach(root, "messages", p, (n, path) -> messages.add(readChatMessage(n, path, p)));
            }
            case "SCENE" -> {
                c.set("character", root.get("character"));
                if (!SceneContent.isCharacter(root.get("character"))) {
                    p.add("character", SceneContent.CHARACTER_REQUIRED);
                    c.put("character", SceneContent.CHARACTERS.get(0)); // so the rest is checked too
                }
                ArrayNode messages = c.putArray("messages");
                forEach(root, "messages", p, (n, path) -> messages.add(readChatMessage(n, path, p)));
            }
            default -> throw new IllegalStateException(kind);
        }
        return new Activity(c, first, second, own);
    }

    /**
     * One message of a conversation in its stored shape: the right option is named by its text. Every problem is
     * reported at its own path, so whoever wrote the document can find it among up to ten messages.
     */
    private static JsonNode readChatMessage(JsonNode n, String path, Problems p) {
        ObjectNode message = MAPPER.createObjectNode();
        if (!n.isObject()) {
            p.add(path, "Cada mensaje debe ser un objeto {text, options, correct} o {text, accepted}.");
            return message;
        }
        if (n.has("audio") || n.has("audioId")) {
            p.add(path, "La importación no admite audio: añádelo después en el editor.");
            return message;
        }
        if (isBlank(n.get("text"))) {
            p.add(path + ".text", "Falta el texto del mensaje («text»).");
        }
        message.set("text", n.get("text"));
        JsonNode options = n.get("options");
        JsonNode accepted = n.get("accepted");
        if (options != null && accepted != null) {
            p.add(path, "Un mensaje lleva «options» o «accepted», no las dos cosas.");
        } else if (options != null) {
            ObjectNode reply = message.putObject("reply");
            reply.put("kind", "OPTIONS");
            reply.set("options", options);
            reply.putNull("correct");
            JsonNode correct = n.get("correct");
            if (isBlank(correct)) {
                p.add(path + ".correct", "Falta la respuesta correcta («correct»).");
            } else {
                String right = ChatContent.clean(correct.asText());
                for (int i = 0; i < options.size(); i++) {
                    if (right.equals(ChatContent.clean(options.get(i).asText("")))) {
                        reply.put("correct", i);
                    }
                }
                if (reply.get("correct").isNull()) {
                    p.add(path + ".correct", "«" + correct.asText() + "» no está en «options».");
                }
            }
            for (int i = 0; i < options.size(); i++) {
                if (isBlank(options.get(i))) {
                    p.add(path + ".options[" + i + "]", "La opción está vacía o no es un texto.");
                }
            }
        } else if (accepted != null) {
            ObjectNode reply = message.putObject("reply");
            reply.put("kind", "TEXT");
            reply.set("answers", accepted);
            if (!accepted.isArray() || accepted.isEmpty()) {
                p.add(path + ".accepted", "«accepted» debe ser una lista con al menos una respuesta.");
            }
        } else if (n.has("correct")) {
            p.add(path + ".correct", "«correct» solo se usa junto con «options».");
        }
        try {
            ChatContent.normalizeMessage(message);
        } catch (IllegalArgumentException e) {
            p.add(path, e.getMessage());
        }
        return message;
    }

    private static boolean isBlank(JsonNode n) {
        return n == null || !n.isTextual() || n.asText().isBlank();
    }

    private static JsonNode required(JsonNode root, String field, Problems p) {
        JsonNode n = root.get(field);
        if (n == null || n.isNull()) {
            p.add(field, "Falta «" + field + "».");
        }
        return n;
    }

    private interface Each {
        void accept(JsonNode node, String path);
    }

    private static void forEach(JsonNode root, String field, Problems p, Each each) {
        forEach(root, field, p, field, each);
    }

    private static void forEach(JsonNode root, String field, Problems p, String path, Each each) {
        JsonNode list = root.get(field);
        if (list == null || list.isNull()) {
            p.add(path, "Falta «" + field + "».");
            return;
        }
        if (!list.isArray()) {
            p.add(path, "«" + field + "» debe ser una lista.");
            return;
        }
        for (int i = 0; i < list.size(); i++) {
            each.accept(list.get(i), path + "[" + i + "]");
        }
    }

    /** Assigns every name of the list {@code field} a role; returns them by provisional id, in order. */
    private static Map<UUID, String> assignAll(JsonNode root, String field, Set<String> types, String role,
                                               Refs refs, List<UUID> into) {
        Map<UUID, String> out = new LinkedHashMap<>();
        forEach(root, field, refs.problems, (n, path) -> {
            UUID id = refs.assign(n, path, types, role);
            if (id != null) {
                into.add(id);
                out.put(id, n.asText());
            }
        });
        return out;
    }

    // ---- the existing rules -------------------------------------------------------------------------

    private static JsonNode normalizeActivity(String type, JsonNode content) {
        return switch (type) {
            case "ACTIVITY" -> ActivityContent.normalize(content);
            case "FILL_ANSWER" -> FillAnswerContent.normalize(content, false);
            case "MULTI_BLANK" -> MultiBlankContent.normalize(content, false);
            case "DRAG_DROP_LINKED" -> LinkedDragDropContent.normalize(content);
            case "MATCHING" -> MatchingContent.normalize(content);
            case "SORT" -> SortContent.normalize(content);
            case "CLASSIFY" -> ClassifyContent.normalize(content);
            case "FIND_ERRORS" -> FindErrorsContent.normalize(content);
            case "CHAT" -> ChatContent.normalize(content);
            case "SCENE" -> SceneContent.normalize(content);
            default -> throw new IllegalStateException(type);
        };
    }

    /** In-memory blocks standing in for the ones to create, so the existing playability rules can run. */
    private static List<PageBlock> standIns(Map<String, Local> blocks, UUID pageId) {
        List<PageBlock> out = new ArrayList<>();
        for (Local b : blocks.values()) {
            out.add(new PageBlock(b.id(), pageId, b.type(), b.content(), 0, null, null, null, null, 0, null,
                    null, null, null, null, null, null));
            if (b.titleId() != null) {
                out.add(new PageBlock(b.titleId(), pageId, "TEXT", b.titleContent(), 0, null, null, null, null, 0,
                        b.id(), null, null, null, null, null, null));
            }
        }
        return out;
    }

    private static void requirePlayable(String type, JsonNode content, List<PageBlock> blocks, Activity activity,
                                        Problems p) {
        switch (type) {
            case "ACTIVITY" -> {
                if (!ActivityContent.isPlayable(content, ActivityContent.existingAnswers(content, blocks))) {
                    p.add(ACTIVITY_NAME, "Una pregunta necesita al menos " + ActivityContent.MIN_ANSWERS
                            + " respuestas y la correcta entre ellas.");
                }
            }
            case "FILL_ANSWER" -> {
                if (!FillAnswerContent.isPlayable(content, blocks)) {
                    p.add(ACTIVITY_NAME, "La actividad necesita su cuadro de texto y al menos una respuesta aceptada.");
                }
            }
            case "MULTI_BLANK" -> {
                if (!MultiBlankContent.isPlayable(content, blocks)) {
                    p.add(ACTIVITY_NAME, "La actividad necesita al menos un hueco.");
                }
            }
            case "DRAG_DROP_LINKED" -> {
                if (!LinkedDragDropContent.isPlayable(content, blocks)) {
                    p.add(ACTIVITY_NAME, "La actividad necesita al menos " + LinkedDragDropContent.MIN_ITEMS
                            + " elementos, un destino y que cada destino acepte al menos un elemento.");
                }
            }
            case "MATCHING" -> {
                if (!MatchingContent.isPlayable(content, blocks)) {
                    p.add(ACTIVITY_NAME, "La actividad necesita al menos " + MatchingContent.MIN_LEFT
                            + " elementos a la izquierda, cada uno emparejado con uno de la derecha.");
                }
            }
            case "SORT" -> {
                if (!SortContent.isPlayable(content, blocks)) {
                    p.add(ACTIVITY_NAME, "La actividad necesita al menos " + SortContent.MIN_ITEMS
                            + " elementos, y no todos iguales.");
                }
            }
            case "CLASSIFY" -> {
                for (ClassifyContent.Problem problem : ClassifyContent.problems(content, blocks)) {
                    p.add(ACTIVITY_NAME, switch (problem) {
                        case FEW_CATEGORIES -> "La actividad necesita al menos " + ClassifyContent.MIN_CATEGORIES
                                + " categorías.";
                        case FEW_ITEMS -> "La actividad necesita al menos " + ClassifyContent.MIN_ITEMS + " elementos.";
                        case UNASSIGNED_ITEM -> "Cada elemento necesita su categoría.";
                        case EMPTY_CATEGORY -> "Cada categoría necesita al menos un elemento.";
                        case ITEM_IN_CATEGORY -> "Un elemento no puede estar dentro de una categoría.";
                        case IDENTICAL_ACROSS_CATEGORIES -> "Dos elementos iguales no pueden ir en categorías distintas.";
                    });
                }
            }
            case "FIND_ERRORS" -> {
                if (!FindErrorsContent.isPlayable(content, blocks)) {
                    p.add(ACTIVITY_NAME, "La actividad necesita al menos " + FindErrorsContent.MIN_ITEMS
                            + " elementos, con al menos un error y un elemento correcto.");
                }
            }
            case "CHAT", "SCENE" -> {
                for (ChatContent.Problem problem : "SCENE".equals(type)
                        ? SceneContent.problems(content) : ChatContent.problems(content)) {
                    p.add(problem.message() < 0 ? "messages" : "messages[" + problem.message() + "]",
                            switch (problem.code()) {
                                case CONTACT -> "Falta el nombre del contacto.";
                                case NO_REPLY -> "Al menos un mensaje debe esperar una respuesta.";
                                case EMPTY_MESSAGE -> "Falta el texto del mensaje.";
                                case OPTIONS -> "Hay una opción vacía.";
                                case CORRECT -> "Falta la respuesta correcta.";
                                case ANSWERS -> "Falta una respuesta aceptada.";
                            });
                }
            }
            default -> throw new IllegalStateException(type);
        }
    }

    // ---- arrangement ---------------------------------------------------------------------------------

    /** Spec FR-015: the activity first, then the kind's blocks in rows of at most {@link PageLayout#MAX_PER_ROW}. */
    static List<List<UUID>> defaultRows(String type, UUID activityId, Activity activity, long seed) {
        List<List<UUID>> rows = new ArrayList<>();
        rows.add(List.of(activityId));
        Random random = new Random(seed);
        switch (type) {
            case "FILL_ANSWER", "MULTI_BLANK" -> rows.addAll(activity.ownRows());
            case "DRAG_DROP_LINKED" -> {
                rows.addAll(chunk(activity.first()));
                rows.addAll(activity.ownRows());
            }
            case "MATCHING", "CLASSIFY" -> {
                rows.addAll(chunk(activity.first()));
                List<UUID> shuffled = new ArrayList<>(activity.second());
                Collections.shuffle(shuffled, random);
                rows.addAll(chunk(shuffled));
            }
            default -> rows.addAll(chunk(activity.first()));
        }
        return rows;
    }

    private static List<List<UUID>> chunk(List<UUID> ids) {
        List<List<UUID>> out = new ArrayList<>();
        for (int i = 0; i < ids.size(); i += PageLayout.MAX_PER_ROW) {
            out.add(List.copyOf(ids.subList(i, Math.min(ids.size(), i + PageLayout.MAX_PER_ROW))));
        }
        return out;
    }

    /** Spec FR-016: the document's own rows, by local name; every created top-level block exactly once. */
    private static List<List<UUID>> readLayout(JsonNode layout, Map<String, Local> blocks, UUID activityId,
                                               Problems p) {
        JsonNode raw = layout.isObject() ? layout.get("rows") : null;
        if (raw == null || !raw.isArray()) {
            p.add("layout.rows", "«layout.rows» debe ser una lista de filas (listas de nombres de bloques).");
            return null;
        }
        List<List<UUID>> rows = new ArrayList<>();
        Set<String> placed = new HashSet<>();
        for (int r = 0; r < raw.size(); r++) {
            JsonNode row = raw.get(r);
            String rowPath = "layout.rows[" + r + "]";
            if (!row.isArray() || row.isEmpty()) {
                p.add(rowPath, "Cada fila debe ser una lista con al menos un bloque.");
                continue;
            }
            if (row.size() > PageLayout.MAX_PER_ROW) {
                p.add(rowPath, "Una fila no puede tener más de " + PageLayout.MAX_PER_ROW + " bloques.");
            }
            List<UUID> ids = new ArrayList<>();
            for (int c = 0; c < row.size(); c++) {
                JsonNode cell = row.get(c);
                String path = rowPath + "[" + c + "]";
                String name = cell.isTextual() ? cell.asText() : null;
                UUID id = name == null ? null
                        : ACTIVITY_NAME.equals(name) ? activityId
                        : blocks.containsKey(name) ? blocks.get(name).id() : null;
                if (id == null) {
                    p.add(path, name == null ? "Debe ser el nombre (texto) de un bloque."
                            : "«" + name + "» no es un bloque del documento.");
                    continue;
                }
                if (!placed.add(name)) {
                    p.add(path, "«" + name + "» aparece dos veces en las filas.");
                    continue;
                }
                ids.add(id);
            }
            if (!ids.isEmpty()) {
                rows.add(ids);
            }
        }
        if (!placed.contains(ACTIVITY_NAME)) {
            p.add("layout.rows", "Falta colocar «" + ACTIVITY_NAME + "» (la actividad) en las filas.");
        }
        for (Local b : blocks.values()) {
            if (!placed.contains(b.name())) {
                p.add("layout.rows", "Falta colocar «" + b.name() + "» en las filas.");
            }
        }
        return rows;
    }

    // ---- helpers -------------------------------------------------------------------------------------

    private static JsonNode replaceIds(JsonNode node, Map<String, String> byText) {
        if (node.isObject()) {
            ObjectNode obj = (ObjectNode) node;
            List<Map.Entry<String, JsonNode>> entries = new ArrayList<>(obj.properties());
            for (Map.Entry<String, JsonNode> e : entries) {
                obj.set(e.getKey(), replaceIds(e.getValue(), byText));
            }
            return obj;
        }
        if (node.isArray()) {
            ArrayNode arr = (ArrayNode) node;
            for (int i = 0; i < arr.size(); i++) {
                arr.set(i, replaceIds(arr.get(i), byText));
            }
            return arr;
        }
        if (node.isTextual() && byText.containsKey(node.asText())) {
            return TextNode.valueOf(byText.get(node.asText()));
        }
        return node;
    }
}

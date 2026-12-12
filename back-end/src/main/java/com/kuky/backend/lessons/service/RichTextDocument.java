package com.kuky.backend.lessons.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.node.ArrayNode;
import com.fasterxml.jackson.databind.node.JsonNodeFactory;
import com.fasterxml.jackson.databind.node.ObjectNode;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Normalizes a rich-text document submitted by the teacher into the only shape that is ever
 * stored or shown: a whitelisted ProseMirror-style tree (paragraph, heading level 2/3, bullet and
 * ordered lists, text with bold/italic/link marks, hard breaks). Anything else is unwrapped to its
 * text or dropped, headings are mapped to the two permitted levels, and link targets are limited
 * to http(s), mailto, tel and same-site paths. The result carries no field capable of holding
 * script, so rendering it through React elements is safe by construction.
 */
public final class RichTextDocument {

    private static final JsonNodeFactory F = JsonNodeFactory.instance;
    private static final int MAX_DEPTH = 20;
    private static final int MAX_HREF_LENGTH = 2000;

    private RichTextDocument() {}

    /** Returns a clean {@code doc} root; never null. Unsafe or unknown parts are removed. */
    public static ObjectNode normalize(JsonNode input) {
        List<ObjectNode> blocks = new ArrayList<>();
        if (input != null && input.isObject()) {
            collectBlocks(input, blocks, 0);
        }
        ObjectNode doc = F.objectNode();
        doc.put("type", "doc");
        ArrayNode content = doc.putArray("content");
        blocks.forEach(content::add);
        return doc;
    }

    /** Total number of characters in text nodes. */
    public static int visibleLength(JsonNode node) {
        if (node == null) {
            return 0;
        }
        int total = "text".equals(node.path("type").asText()) ? node.path("text").asText("").length() : 0;
        for (JsonNode child : node.path("content")) {
            total += visibleLength(child);
        }
        return total;
    }

    /**
     * The visible text of a document as one line: text nodes in order, hard breaks and block boundaries
     * (paragraphs, headings, list items) as spaces, whitespace collapsed, trimmed. Used to compare sort
     * items (spec 086); mirrored by {@code plainText} in {@code front-end/src/lib/sortActivity.ts} — keep identical.
     */
    public static String plainText(JsonNode node) {
        StringBuilder sb = new StringBuilder();
        appendPlain(node, sb);
        return sb.toString().replaceAll("\\s+", " ").trim();
    }

    private static void appendPlain(JsonNode node, StringBuilder sb) {
        if (node == null) {
            return;
        }
        String type = node.path("type").asText();
        if ("text".equals(type)) {
            sb.append(node.path("text").asText(""));
            return;
        }
        if ("hardBreak".equals(type)) {
            sb.append(' ');
            return;
        }
        for (JsonNode child : node.path("content")) {
            appendPlain(child, sb);
        }
        sb.append(' ');
    }

    /** True when some text node holds a non-whitespace character. */
    public static boolean hasVisibleText(JsonNode node) {
        if (node == null) {
            return false;
        }
        if ("text".equals(node.path("type").asText()) && !node.path("text").asText("").isBlank()) {
            return true;
        }
        for (JsonNode child : node.path("content")) {
            if (hasVisibleText(child)) {
                return true;
            }
        }
        return false;
    }

    /** http(s), mailto, tel, or a same-site path starting with exactly one '/'. */
    public static boolean isSafeHref(String href) {
        if (href == null) {
            return false;
        }
        String h = href.trim();
        if (h.isEmpty() || h.length() > MAX_HREF_LENGTH) {
            return false;
        }
        for (int i = 0; i < h.length(); i++) {
            char c = h.charAt(i);
            if (c <= 0x20 || c == 0x7f) {
                return false;
            }
        }
        if (h.charAt(0) == '/') {
            return h.length() == 1 || (h.charAt(1) != '/' && h.charAt(1) != '\\');
        }
        String lower = h.toLowerCase(Locale.ROOT);
        return hasBody(lower, "http://") || hasBody(lower, "https://")
                || hasBody(lower, "mailto:") || hasBody(lower, "tel:");
    }

    private static boolean hasBody(String lower, String scheme) {
        return lower.startsWith(scheme) && lower.length() > scheme.length();
    }

    // ---- blocks ----------------------------------------------------------------------------

    private static void collectBlocks(JsonNode node, List<ObjectNode> out, int depth) {
        if (depth > MAX_DEPTH) {
            return;
        }
        String type = node.path("type").asText("");
        switch (type) {
            case "paragraph" -> addIfNotEmpty(out, textBlock("paragraph", null, node, depth));
            case "heading" -> {
                int level = node.path("attrs").path("level").asInt(2) <= 2 ? 2 : 3;
                addIfNotEmpty(out, textBlock("heading", level, node, depth));
            }
            case "bulletList", "orderedList" -> {
                ObjectNode list = list(type, node, depth);
                if (list != null) {
                    out.add(list);
                }
            }
            case "text", "hardBreak" -> {
                // Stray inline content at block level: gather the run into a paragraph.
                ObjectNode p = F.objectNode();
                p.put("type", "paragraph");
                ArrayNode content = p.putArray("content");
                inline(node, content, depth + 1);
                addIfNotEmpty(out, p);
            }
            default -> {
                // doc, listItem outside a list, unknown wrapper: unwrap and keep its content.
                for (JsonNode child : node.path("content")) {
                    collectBlocks(child, out, depth + 1);
                }
            }
        }
    }

    private static ObjectNode textBlock(String type, Integer level, JsonNode node, int depth) {
        ObjectNode block = F.objectNode();
        block.put("type", type);
        if (level != null) {
            block.putObject("attrs").put("level", level);
        }
        ArrayNode content = block.putArray("content");
        for (JsonNode child : node.path("content")) {
            inline(child, content, depth + 1);
        }
        return block;
    }

    private static ObjectNode list(String type, JsonNode node, int depth) {
        ObjectNode list = F.objectNode();
        list.put("type", type);
        ArrayNode items = list.putArray("content");
        for (JsonNode child : node.path("content")) {
            List<ObjectNode> itemBlocks = new ArrayList<>();
            if ("listItem".equals(child.path("type").asText(""))) {
                for (JsonNode inner : child.path("content")) {
                    collectBlocks(inner, itemBlocks, depth + 1);
                }
            } else {
                collectBlocks(child, itemBlocks, depth + 1);
            }
            if (!itemBlocks.isEmpty()) {
                ObjectNode item = F.objectNode();
                item.put("type", "listItem");
                ArrayNode itemContent = item.putArray("content");
                itemBlocks.forEach(itemContent::add);
                items.add(item);
            }
        }
        return items.isEmpty() ? null : list;
    }

    private static void addIfNotEmpty(List<ObjectNode> out, ObjectNode block) {
        if (hasVisibleText(block)) {
            out.add(block);
        }
    }

    // ---- inline ----------------------------------------------------------------------------

    private static void inline(JsonNode node, ArrayNode out, int depth) {
        if (depth > MAX_DEPTH) {
            return;
        }
        String type = node.path("type").asText("");
        if ("text".equals(type)) {
            String text = node.path("text").asText("");
            if (!text.isEmpty()) {
                ObjectNode t = F.objectNode();
                t.put("type", "text");
                t.put("text", text);
                ArrayNode marks = marks(node.path("marks"));
                if (!marks.isEmpty()) {
                    t.set("marks", marks);
                }
                out.add(t);
            }
        } else if ("hardBreak".equals(type)) {
            ObjectNode br = F.objectNode();
            br.put("type", "hardBreak");
            out.add(br);
        } else {
            // Unknown or nested block inside inline context: keep only its text.
            for (JsonNode child : node.path("content")) {
                inline(child, out, depth + 1);
            }
        }
    }

    private static ArrayNode marks(JsonNode raw) {
        ArrayNode marks = F.arrayNode();
        boolean bold = false;
        boolean italic = false;
        boolean link = false;
        for (JsonNode m : raw) {
            switch (m.path("type").asText("")) {
                case "bold" -> {
                    if (!bold) {
                        marks.add(F.objectNode().put("type", "bold"));
                        bold = true;
                    }
                }
                case "italic" -> {
                    if (!italic) {
                        marks.add(F.objectNode().put("type", "italic"));
                        italic = true;
                    }
                }
                case "link" -> {
                    String href = m.path("attrs").path("href").asText(null);
                    if (!link && isSafeHref(href)) {
                        ObjectNode mark = F.objectNode().put("type", "link");
                        mark.putObject("attrs").put("href", href.trim());
                        marks.add(mark);
                        link = true;
                    }
                }
                default -> { /* unknown mark: dropped, the text stays */ }
            }
        }
        return marks;
    }
}

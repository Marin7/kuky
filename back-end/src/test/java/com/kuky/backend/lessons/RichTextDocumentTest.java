package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.RichTextDocument;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class RichTextDocumentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    private static String text(String t, String marks) {
        return "{\"type\":\"text\",\"text\":\"" + t + "\"" + (marks == null ? "" : ",\"marks\":" + marks) + "}";
    }

    private static String doc(String... blocks) {
        return "{\"type\":\"doc\",\"content\":[" + String.join(",", blocks) + "]}";
    }

    private static String p(String... inline) {
        return "{\"type\":\"paragraph\",\"content\":[" + String.join(",", inline) + "]}";
    }

    @Test
    void allowedFormattingIsKept() throws Exception {
        JsonNode out = RichTextDocument.normalize(json(doc(
                "{\"type\":\"heading\",\"attrs\":{\"level\":2},\"content\":[" + text("Título", null) + "]}",
                p(text("negrita", "[{\"type\":\"bold\"}]"), text(" y ", null),
                        text("cursiva", "[{\"type\":\"italic\"}]")),
                "{\"type\":\"bulletList\",\"content\":[{\"type\":\"listItem\",\"content\":[" + p(text("uno", null)) + "]}]}",
                "{\"type\":\"orderedList\",\"content\":[{\"type\":\"listItem\",\"content\":[" + p(text("dos", null)) + "]}]}")));
        assertEquals("doc", out.path("type").asText());
        assertEquals(4, out.path("content").size());
        assertEquals("heading", out.at("/content/0/type").asText());
        assertEquals(2, out.at("/content/0/attrs/level").asInt());
        assertEquals("bold", out.at("/content/1/content/0/marks/0/type").asText());
        assertEquals("italic", out.at("/content/1/content/2/marks/0/type").asText());
        assertEquals("bulletList", out.at("/content/2/type").asText());
        assertEquals("listItem", out.at("/content/2/content/0/type").asText());
        assertEquals("orderedList", out.at("/content/3/type").asText());
    }

    @Test
    void plainTextJoinsBlocksAndBreaksWithSingleSpacesAndIgnoresFormatting() throws Exception {
        JsonNode out = RichTextDocument.normalize(json(doc(
                p(text("Me ", "[{\"type\":\"bold\"}]"), text("llamo", null)),
                p(text("  Ana ", null), "{\"type\":\"hardBreak\"}", text("y tú", null)),
                "{\"type\":\"bulletList\",\"content\":[{\"type\":\"listItem\",\"content\":[" + p(text("uno", null)) + "]}]}")));
        assertEquals("Me llamo Ana y tú uno", RichTextDocument.plainText(out));
        assertEquals("", RichTextDocument.plainText(null));
    }

    @Test
    void headingLevelsAreMappedToTheTwoPermitted() throws Exception {
        for (int level : new int[] {1, 2}) {
            JsonNode out = RichTextDocument.normalize(json(doc(
                    "{\"type\":\"heading\",\"attrs\":{\"level\":" + level + "},\"content\":[" + text("x", null) + "]}")));
            assertEquals(2, out.at("/content/0/attrs/level").asInt(), "level " + level);
        }
        for (int level : new int[] {3, 4, 5, 6}) {
            JsonNode out = RichTextDocument.normalize(json(doc(
                    "{\"type\":\"heading\",\"attrs\":{\"level\":" + level + "},\"content\":[" + text("x", null) + "]}")));
            assertEquals(3, out.at("/content/0/attrs/level").asInt(), "level " + level);
        }
    }

    @Test
    void unsafeLinkTargetsAreStrippedButTextStays() throws Exception {
        for (String href : new String[] {"javascript:alert(1)", "data:text/html,x", "//evil.com",
                "/\\\\evil.com", "vbscript:x", "JaVaScRiPt:alert(1)", "ftp://x", "relative/path", ""}) {
            JsonNode out = RichTextDocument.normalize(json(doc(p(
                    text("clic", "[{\"type\":\"link\",\"attrs\":{\"href\":\"" + href + "\"}}]")))));
            JsonNode node = out.at("/content/0/content/0");
            assertEquals("clic", node.path("text").asText(), href);
            assertTrue(node.path("marks").isMissingNode(), "link kept for: " + href);
        }
    }

    @Test
    void safeLinkTargetsAreKept() throws Exception {
        for (String href : new String[] {"https://example.com/a?b=c", "http://example.com", "mailto:a@b.es",
                "tel:+34600000000", "/unidades/abc", "/"}) {
            JsonNode out = RichTextDocument.normalize(json(doc(p(
                    text("clic", "[{\"type\":\"link\",\"attrs\":{\"href\":\"" + href + "\"}}]")))));
            assertEquals(href, out.at("/content/0/content/0/marks/0/attrs/href").asText(), href);
        }
    }

    @Test
    void unknownNodesMarksAndAttributesAreRemoved() throws Exception {
        JsonNode out = RichTextDocument.normalize(json(doc(
                "{\"type\":\"script\",\"attrs\":{\"src\":\"x\"},\"content\":[" + p(text("dentro", null)) + "]}",
                "{\"type\":\"image\",\"attrs\":{\"src\":\"http://x/y.png\"}}",
                "{\"type\":\"codeBlock\",\"content\":[" + text("código", null) + "]}",
                p("{\"type\":\"text\",\"text\":\"color\",\"attrs\":{\"onclick\":\"x()\"},"
                        + "\"marks\":[{\"type\":\"textStyle\",\"attrs\":{\"color\":\"red\"}},{\"type\":\"bold\",\"attrs\":{\"onclick\":\"x\"}}]}"))));
        String s = out.toString();
        assertFalse(s.contains("script"));
        assertFalse(s.contains("image"));
        assertFalse(s.contains("onclick"));
        assertFalse(s.contains("textStyle"));
        assertFalse(s.contains("http://x"));
        assertTrue(s.contains("dentro"));
        assertTrue(s.contains("código"));
        assertEquals("bold", out.at("/content/2/content/0/marks/0/type").asText());
        assertEquals(1, out.at("/content/2/content/0/marks").size());
    }

    @Test
    void emptyAndWhitespaceOnlyDocumentsHaveNoVisibleText() throws Exception {
        assertFalse(RichTextDocument.hasVisibleText(RichTextDocument.normalize(null)));
        assertFalse(RichTextDocument.hasVisibleText(RichTextDocument.normalize(json("{}"))));
        assertFalse(RichTextDocument.hasVisibleText(RichTextDocument.normalize(json(doc(p(), p(text("   ", null)))))));
        assertEquals(0, RichTextDocument.normalize(json(doc(p(), p(text("  ", null))))).path("content").size());
    }

    @Test
    void visibleLengthSumsTextNodes() throws Exception {
        JsonNode out = RichTextDocument.normalize(json(doc(p(text("abcde", null)), p(text("fg", null)))));
        assertEquals(7, RichTextDocument.visibleLength(out));
    }

    @Test
    void nestedListsKeepOnlyListStructure() throws Exception {
        String nested = "{\"type\":\"bulletList\",\"content\":[{\"type\":\"listItem\",\"content\":["
                + p(text("a", null))
                + ",{\"type\":\"orderedList\",\"content\":[{\"type\":\"listItem\",\"content\":[" + p(text("b", null)) + "]}]}"
                + "]}]}";
        JsonNode out = RichTextDocument.normalize(json(doc(nested)));
        assertEquals("orderedList", out.at("/content/0/content/0/content/1/type").asText());
        assertEquals("b", out.at("/content/0/content/0/content/1/content/0/content/0/content/0/text").asText());
    }

    @Test
    void veryDeepInputDoesNotOverflowTheStack() throws Exception {
        StringBuilder open = new StringBuilder();
        StringBuilder close = new StringBuilder();
        for (int i = 0; i < 300; i++) {
            open.append("{\"type\":\"x\",\"content\":[");
            close.append("]}");
        }
        JsonNode out = RichTextDocument.normalize(json(open + p(text("hola", null)) + close));
        assertEquals("doc", out.path("type").asText());
    }

    @Test
    void isSafeHrefEdgeCases() {
        assertFalse(RichTextDocument.isSafeHref(null));
        assertFalse(RichTextDocument.isSafeHref("https://"));
        assertFalse(RichTextDocument.isSafeHref("https://a b"));
        assertFalse(RichTextDocument.isSafeHref("/a\nb"));
        assertTrue(RichTextDocument.isSafeHref("  https://ok.es  "));
        assertTrue(RichTextDocument.isSafeHref("HTTPS://OK.ES"));
    }
}

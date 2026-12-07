package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.kuky.backend.lessons.service.Translations;
import com.kuky.backend.lessons.service.Translations.Owner;
import org.junit.jupiter.api.Test;

import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TranslationsTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final Map<String, String> ACTIVITY_ORIGINALS =
            Map.of("prompt", "¿De qué color es el cielo?", "explanation", "El cielo es azul.");
    private static final JsonNode DOC = json("{'type':'doc','content':[{'type':'paragraph','content':"
            + "[{'type':'text','text':'Hola'}]}]}");

    private static JsonNode json(String s) {
        try {
            return M.readTree(s.replace('\'', '"'));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static String repeat(int n) {
        return "a".repeat(n);
    }

    private static ObjectNode activity(String raw) {
        return Translations.normalize(Owner.ACTIVITY, json(raw), ACTIVITY_ORIGINALS, null);
    }

    @Test
    void keepsWhitelistedLanguagesAndFieldsOnly() {
        ObjectNode t = activity("{'ro':{'prompt':' Ce culoare? ','answers':['x']},'fr':{'prompt':'Quelle?'},"
                + "'en':{'explanation':'The sky is blue.'}}");
        assertEquals("Ce culoare?", t.path("ro").path("prompt").asText());
        assertFalse(t.path("ro").has("answers"));
        assertFalse(t.has("fr"));
        assertEquals("The sky is blue.", t.path("en").path("explanation").asText());
    }

    @Test
    void dropsWhitespaceAndEmptyValuesAndReturnsNullWhenNothingRemains() {
        assertNull(activity("{'ro':{'prompt':'   ','explanation':''},'en':{}}"));
        assertNull(activity("{}"));
        assertNull(Translations.normalize(Owner.ACTIVITY, null, ACTIVITY_ORIGINALS, null));
        assertNull(Translations.normalize(Owner.ACTIVITY, json("'x'"), ACTIVITY_ORIGINALS, null));
        ObjectNode t = activity("{'ro':{'prompt':'Ce?','explanation':'  '}}");
        assertFalse(t.path("ro").has("explanation"));
    }

    @Test
    void removesControlCharacters() {
        ObjectNode t = activity("{'ro':{'prompt':'Ce\\tculoare\\u0007?'}}");
        assertEquals("Ce culoare?", t.path("ro").path("prompt").asText());
    }

    @Test
    void pageDescriptionKeepsLineBreaks() {
        ObjectNode t = Translations.normalize(Owner.PAGE, json("{'ro':{'description':'Unu\\ndoi'}}"),
                Map.of("title", "Título", "description", "Uno\ndos"), null);
        assertEquals("Unu\ndoi", t.path("ro").path("description").asText());
    }

    @Test
    void appliesTheOriginalsLimits() {
        Map<String, String> page = Map.of("title", "Título", "description", "Descripción");
        Translations.normalize(Owner.PAGE, json("{'ro':{'title':'" + repeat(100) + "'}}"), page, null);
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.PAGE,
                json("{'ro':{'title':'" + repeat(101) + "'}}"), page, null));
        Translations.normalize(Owner.PAGE, json("{'en':{'description':'" + repeat(300) + "'}}"), page, null);
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.PAGE,
                json("{'en':{'description':'" + repeat(301) + "'}}"), page, null));

        activity("{'ro':{'prompt':'" + repeat(300) + "','explanation':'" + repeat(300) + "'}}");
        assertThrows(IllegalArgumentException.class, () -> activity("{'ro':{'prompt':'" + repeat(301) + "'}}"));
        assertThrows(IllegalArgumentException.class,
                () -> activity("{'en':{'explanation':'" + repeat(301) + "'}}"));

        Map<String, String> card = Map.of("label", "Pista", "text", "el cielo");
        Translations.normalize(Owner.FLIP_CARD, json("{'ro':{'label':'" + repeat(60) + "','text':'"
                + repeat(120) + "'}}"), card, null);
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.FLIP_CARD,
                json("{'ro':{'label':'" + repeat(61) + "'}}"), card, null));
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.FLIP_CARD,
                json("{'ro':{'text':'" + repeat(121) + "'}}"), card, null));
    }

    @Test
    void rejectsNonStringValues() {
        assertThrows(IllegalArgumentException.class, () -> activity("{'ro':{'prompt':3}}"));
        assertThrows(IllegalArgumentException.class, () -> activity("{'ro':{'prompt':{'a':1}}}"));
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.TEXT,
                json("{'ro':{'doc':'text'}}"), Map.of(), DOC));
    }

    @Test
    void refusesTranslatingAnEmptyOriginal() {
        Map<String, String> noExplanation = Map.of("prompt", "¿Qué?", "explanation", "");
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.ACTIVITY,
                json("{'ro':{'explanation':'Explicație'}}"), noExplanation, null));
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.PAGE,
                json("{'ro':{'description':'Descriere'}}"), Map.of("title", "T", "description", ""), null));
        // A picture-back card has no back text to translate.
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.FLIP_CARD,
                json("{'en':{'text':'the sky'}}"), Map.of("label", "Pista"), null));
        // An empty translation of an empty original is simply absent.
        assertNull(Translations.normalize(Owner.ACTIVITY, json("{'ro':{'explanation':' '}}"), noExplanation, null));
    }

    @Test
    void normalizesRichTextTranslations() {
        ObjectNode t = Translations.normalize(Owner.TEXT, json("{'ro':{'doc':{'type':'doc','content':["
                + "{'type':'paragraph','content':[{'type':'text','text':'Salut','marks':[{'type':'link','attrs':"
                + "{'href':'javascript:alert(1)'}}]}]},{'type':'script','content':[{'type':'text','text':'x'}]}]}}}"),
                Map.of(), DOC);
        JsonNode doc = t.path("ro").path("doc");
        assertEquals("doc", doc.path("type").asText());
        assertFalse(doc.toString().contains("javascript"));
        assertFalse(doc.toString().contains("script"));
        assertTrue(doc.toString().contains("Salut"));

        assertNull(Translations.normalize(Owner.TEXT, json("{'ro':{'doc':{'type':'doc','content':[]}}}"),
                Map.of(), DOC));
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.TEXT,
                json("{'ro':{'doc':{'type':'doc','content':[{'type':'paragraph','content':[{'type':'text',"
                        + "'text':'Salut'}]}]}}}"), Map.of(), json("{'type':'doc','content':[]}")));
        String big = "{'type':'doc','content':[{'type':'paragraph','content':[{'type':'text','text':'"
                + repeat(10_001) + "'}]}]}";
        assertThrows(IllegalArgumentException.class, () -> Translations.normalize(Owner.TEXT,
                json("{'en':{'doc':" + big + "}}"), Map.of(), DOC));
    }

    @Test
    void ownerOfEveryBlockType() {
        assertEquals(Owner.TEXT, Translations.ownerOf("TEXT"));
        assertEquals(Owner.FLIP_CARD, Translations.ownerOf("FLIP_CARD"));
        for (String type : new String[]{"ACTIVITY", "FILL_ANSWER", "MULTI_BLANK", "MATCHING", "DRAG_DROP_LINKED"}) {
            assertEquals(Owner.ACTIVITY, Translations.ownerOf(type));
        }
        for (String type : new String[]{"IMAGE", "BUTTON", "TEXT_INPUT", "GROUP", null}) {
            assertNull(Translations.ownerOf(type));
        }
    }

    @Test
    void originalsComeFromTheNormalizedContent() {
        assertEquals(Map.of("label", "Pista", "text", "el cielo"), Translations.originalsOf("FLIP_CARD",
                json("{'front':{'kind':'ICON','label':'Pista'},'back':{'kind':'TEXT','text':'el cielo'}}")));
        assertEquals(Map.of("label", ""), Translations.originalsOf("FLIP_CARD",
                json("{'front':{'kind':'ICON','label':''},'back':{'kind':'IMAGE','alt':''}}")));
        assertEquals(Map.of("prompt", "P", "explanation", ""),
                Translations.originalsOf("MATCHING", json("{'prompt':'P'}")));
    }
}

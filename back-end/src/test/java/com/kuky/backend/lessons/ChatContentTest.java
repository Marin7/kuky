package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.service.ChatContent;
import com.kuky.backend.lessons.service.ChatContent.Problem;
import com.kuky.backend.lessons.service.ChatContent.ProblemCode;
import org.junit.jupiter.api.Test;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import java.util.List;
import java.util.UUID;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Spec 098: the pure rules of a CHAT block. */
class ChatContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final String CLIP = UUID.randomUUID().toString();

    /** Single quotes for readability. */
    private static JsonNode json(String s) {
        try {
            return M.readTree(s.replace('\'', '"'));
        } catch (Exception e) {
            throw new IllegalArgumentException(e);
        }
    }

    private static JsonNode chat(String... messages) {
        return ChatContent.normalize(json("{'prompt':'P','explanation':'SECRETO','contact':'Lucía','messages':["
                + String.join(",", messages) + "]}"));
    }

    private static String text(String text, String reply) {
        return "{'text':'" + text + "','reply':" + reply + "}";
    }

    private static String options(String a, String b, String c, String correct) {
        return "{'kind':'OPTIONS','options':['" + a + "','" + b + "','" + c + "'],'correct':" + correct + "}";
    }

    private static String written(String answers) {
        return "{'kind':'TEXT','answers':[" + answers + "]}";
    }

    private static final String CHOICE = options("Uno", "Dos", "Tres", "1");

    private static void refused(String message) {
        assertThrows(IllegalArgumentException.class, () -> chat(message), message);
    }

    // ---- normalize ------------------------------------------------------------------------------------

    @Test
    void emptyChatIsAValidDraft() {
        assertEquals(json("{'prompt':'','explanation':'','contact':'','messages':[]}"), ChatContent.normalize(json("{}")));
        assertThrows(IllegalArgumentException.class, () -> ChatContent.normalize(null));
        assertThrows(IllegalArgumentException.class, () -> ChatContent.normalize(json("[]")));
        assertThrows(IllegalArgumentException.class, () -> ChatContent.normalize(json("{'messages':{}}")));
        assertThrows(IllegalArgumentException.class, () -> ChatContent.normalize(json("{'contact':3}")));
    }

    @Test
    void storedShape_dropsUnknownFieldsAndCleansText() {
        JsonNode c = ChatContent.normalize(json("{'contact':'  Lucía ','x':1,'messages':[{'text':' Hola\\n  Ana ','y':2},"
                + "{'audioId':'" + CLIP + "','audioVersion':7,'reply':null}]}"));
        assertEquals(json("{'prompt':'','explanation':'','contact':'Lucía','messages':["
                + "{'text':'Hola Ana','audioId':null,'reply':null},"
                + "{'text':'','audioId':'" + CLIP + "','reply':null}]}"), c);
        assertEquals(c, ChatContent.normalize(c), "normalizing again changes nothing");
    }

    @Test
    void limits() {
        for (String[] f : new String[][] {{"prompt", "300"}, {"explanation", "300"}, {"contact", "40"}}) {
            int max = Integer.parseInt(f[1]);
            assertDoesNotThrow(() -> ChatContent.normalize(json("{'" + f[0] + "':'" + "x".repeat(max) + "'}")));
            assertThrows(IllegalArgumentException.class,
                    () -> ChatContent.normalize(json("{'" + f[0] + "':'" + "x".repeat(max + 1) + "'}")), f[0]);
        }
        assertDoesNotThrow(() -> chat(text("x".repeat(300), "null")));
        refused(text("x".repeat(301), "null"));
        assertDoesNotThrow(() -> chat(text("a", options("x".repeat(100), "b", "c", "0"))));
        refused(text("a", options("x".repeat(101), "b", "c", "0")));
        assertDoesNotThrow(() -> chat(text("a", written("'" + "x".repeat(100) + "'"))));
        refused(text("a", written("'" + "x".repeat(101) + "'")));
        assertDoesNotThrow(() -> chat(text("a", written("'1','2','3','4','5'"))));
        refused(text("a", written("'1','2','3','4','5','6'")));
        assertDoesNotThrow(() -> chat(Collections.nCopies(10, text("a", "null")).toArray(String[]::new)));
        assertThrows(ActivityFullException.class,
                () -> chat(Collections.nCopies(11, text("a", "null")).toArray(String[]::new)));
    }

    @Test
    void messageIsTextOrClip_neverBoth() {
        refused("{'text':'Hola','audioId':'" + CLIP + "'}");
        refused("{'audioId':'no-uuid'}");
        assertEquals(List.of(UUID.fromString(CLIP)),
                List.copyOf(ChatContent.audioIds(chat("{'audioId':'" + CLIP + "'}", "{'audioId':'" + CLIP + "'}"))));
    }

    @Test
    void optionsRules() {
        refused(text("a", "{'kind':'OPTIONS','options':['a','b']}"));
        refused(text("a", "{'kind':'OTRO'}"));
        refused(text("a", options("Sí", " Sí ", "No", "0")));
        refused(text("a", options("a", "b", "c", "3")));
        refused(text("a", options("a", "b", "c", "'a'")));
        assertDoesNotThrow(() -> chat(text("a", options("españa", "España", "ESPAÑA", "1"))));
        assertDoesNotThrow(() -> chat(text("a", options("", "", "", "null"))));
        assertTrue(chat(text("a", options("", "b", "c", "0"))).at("/messages/0/reply/correct").isNull(),
                "an empty option cannot be the right one");
    }

    @Test
    void writtenRepliesDropEmptyAndEquivalentOnes() {
        assertEquals(json("['Soy yo','sí']"),
                chat(text("a", written("'Soy  yo','','soy yo','sí'"))).at("/messages/0/reply/answers"));
    }

    // ---- problems -------------------------------------------------------------------------------------

    @Test
    void problemsInOrder() {
        assertEquals(List.of(new Problem(ProblemCode.CONTACT, -1), new Problem(ProblemCode.NO_REPLY, -1)),
                ChatContent.problems(ChatContent.normalize(json("{}"))));
        assertEquals(List.of(new Problem(ProblemCode.EMPTY_MESSAGE, 0), new Problem(ProblemCode.OPTIONS, 0),
                        new Problem(ProblemCode.CORRECT, 0), new Problem(ProblemCode.ANSWERS, 1)),
                ChatContent.problems(chat(text("", options("a", "", "", "null")), text("b", written("")))));
        assertTrue(ChatContent.isPlayable(chat(text("a", CHOICE))));
        assertTrue(ChatContent.isPlayable(chat("{'audioId':'" + CLIP + "','reply':" + written("'x'") + "}")));
        assertFalse(ChatContent.isPlayable(chat(text("a", "null"))));
    }

    // ---- what visitors get ----------------------------------------------------------------------------

    private static final JsonNode TALK = chat(text("Hola", "null"), text("¿Nombre?", CHOICE),
            text("Encantada", "null"), text("¿De dónde?", written("'Soy de Rumanía'")), text("Adiós", "null"));

    private static List<Integer> steps(List<JsonNode> messages) {
        return messages.stream().map(m -> m.path("step").asInt()).toList();
    }

    @Test
    void segmentsStopAtTheNextReply() {
        assertEquals(List.of(0, 1), steps(ChatContent.next(TALK, -1)));
        assertEquals(List.of(2, 3), steps(ChatContent.next(TALK, 1)));
        assertEquals(List.of(4), steps(ChatContent.next(TALK, 3)));
        assertEquals(List.of(), steps(ChatContent.next(TALK, 4)));
        assertFalse(ChatContent.endsAfter(TALK, 1));
        assertTrue(ChatContent.endsAfter(TALK, 3));
    }

    @Test
    void publicViewGivesNothingAway() {
        JsonNode v = ChatContent.publicView(TALK);
        assertEquals(json("{'prompt':'P','contact':'Lucía','hasAudio':false,'opening':["
                + "{'step':0,'text':'Hola','reply':null},"
                + "{'step':1,'text':'¿Nombre?','reply':{'kind':'OPTIONS','options':['Uno','Dos','Tres']}}]}"), v);
        assertEquals(json("{'kind':'TEXT'}"), ChatContent.next(TALK, 1).get(1).path("reply"));
        // A clip further on shows the mute control from the start.
        assertTrue(ChatContent.publicView(chat(text("a", CHOICE), "{'audioId':'" + CLIP + "'}")).path("hasAudio").asBoolean());
    }

    // ---- answering ------------------------------------------------------------------------------------

    @Test
    void onlyStepsWithAReplyCanBeAnswered() {
        assertNotNull(ChatContent.replyAt(TALK, 1));
        for (int step : new int[] {-1, 0, 2, 4, 5, 99}) {
            assertNull(ChatContent.replyAt(TALK, step), "step " + step);
        }
    }

    @Test
    void rightAndWrong() {
        JsonNode choice = ChatContent.replyAt(TALK, 1);
        assertTrue(ChatContent.isRight(choice, 1, null));
        assertFalse(ChatContent.isRight(choice, 0, null));
        assertThrows(IllegalArgumentException.class, () -> ChatContent.isRight(choice, null, "Dos"));
        assertThrows(IllegalArgumentException.class, () -> ChatContent.isRight(choice, 3, null));
        JsonNode typed = ChatContent.replyAt(TALK, 3);
        assertTrue(ChatContent.isRight(typed, null, "  soy de   RUMANÍA "));
        for (String wrong : new String[] {"Soy de Rumania", "Soy de Rumanía.", "Rumanía", "", "x".repeat(501)}) {
            assertFalse(ChatContent.isRight(typed, null, wrong), wrong);
        }
        assertThrows(IllegalArgumentException.class, () -> ChatContent.isRight(typed, 1, null));
    }

    @Test
    void anAnswerEndingInDotsAcceptsAnythingThatStartsWithIt() throws Exception {
        for (String accepted : new String[] {"Me llamo…", "Me llamo ...", "me llamo …"}) {
            JsonNode reply = new ObjectMapper()
                    .readTree("{\"kind\":\"TEXT\",\"answers\":[\"" + accepted + "\"]}");
            for (String right : new String[] {"Me llamo Ana", " me  LLAMO Ștefan Popescu. ", "Me llamo Ana, ¿y tú?"}) {
                assertTrue(ChatContent.isRight(reply, null, right), accepted + " / " + right);
            }
            for (String wrong : new String[] {"Me llamo", "Me llamo .", "Me llamo…", "Me llamo ...", "Me llamoAna",
                    "Yo me llamo Ana", "Soy Ana", ""}) {
                assertFalse(ChatContent.isRight(reply, null, wrong), accepted + " / " + wrong);
            }
        }
    }

    @Test
    void anAnswerEndingInPaisAcceptsOnlyCountries() throws Exception {
        JsonNode reply = new ObjectMapper()
                .readTree("{\"kind\":\"TEXT\",\"answers\":[\"Soy de {país}\"]}");
        for (String right : new String[] {"Soy de Rumanía", "soy de  rumania.", "Soy de España", "Soy de la India",
                "Soy de India", "Soy del Perú", "Soy de Perú", "Soy de los Estados Unidos", "Soy de EE. UU.",
                "Soy de El Salvador", "Soy del Vaticano", "Soy de la República de Moldavia"}) {
            assertTrue(ChatContent.isRight(reply, null, right), right);
        }
        for (String wrong : new String[] {"Soy de", "Soy de Bucarest", "Soy de Espana", "Soy de mesa", "España",
                "Soy España", "Soy del Salvador", "Soy de el Perú", "Soy de el Vaticano", "Soy del España", "Soy de la España", "Soy de España y Francia",
                "Soy de {país}", ""}) {
            assertFalse(ChatContent.isRight(reply, null, wrong), wrong);
        }
    }

    @Test
    void theFrontEndHasTheSameCountries() throws Exception {
        String ts = Files.readString(Path.of("../front-end/src/lib/countries.ts"));
        String java = Files.readString(Path.of(
                "src/main/java/com/kuky/backend/lessons/service/Countries.java"));
        assertEquals(names(java, "List.of(", ");"), names(ts, "COUNTRIES = [", "];"));
    }

    private static List<String> names(String source, String from, String to) {
        int start = source.indexOf(from) + from.length();
        List<String> names = Pattern.compile("\"([^\"]+)\"")
                .matcher(source.substring(start, source.indexOf(to, start))).results().map(m -> m.group(1)).toList();
        assertTrue(names.size() > 190);
        return names;
    }
}

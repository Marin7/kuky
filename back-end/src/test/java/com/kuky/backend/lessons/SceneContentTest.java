package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.exception.ActivityFullException;
import com.kuky.backend.lessons.service.ChatContent;
import com.kuky.backend.lessons.service.ChatContent.Problem;
import com.kuky.backend.lessons.service.ChatContent.ProblemCode;
import com.kuky.backend.lessons.service.SceneContent;
import org.junit.jupiter.api.Test;

import java.util.Collections;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Spec 099: what a scene adds to the rules of a chat (see ChatContentTest for those of the messages). */
class SceneContentTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static final String ASKS = "{'text':'¿Y tú?','reply':{'kind':'OPTIONS','options':['a','b','c'],'correct':1}}";

    /** Single quotes for readability. */
    private static JsonNode json(String s) {
        try {
            return M.readTree(s.replace('\'', '"'));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static JsonNode scene(String messages) {
        return SceneContent.normalize(json("{'character':'Paula','messages':[" + messages + "]}"));
    }

    private static Set<String> fields(JsonNode node) {
        Set<String> out = new TreeSet<>();
        node.fieldNames().forEachRemaining(out::add);
        return out;
    }

    @Test
    void onlyTheThreeCharactersAreAccepted() {
        for (String name : List.of("Paula", "Martin", "Chica")) {
            assertEquals(name, SceneContent.normalize(json("{'character':'" + name + "'}")).path("character").asText());
        }
        for (String bad : List.of("{}", "{'character':null}", "{'character':''}", "{'character':'paula'}",
                "{'character':'Lucía'}", "{'character':1}", "[]")) {
            assertThrows(IllegalArgumentException.class, () -> SceneContent.normalize(json(bad)), bad);
        }
        assertThrows(IllegalArgumentException.class, () -> SceneContent.normalize(null));
    }

    @Test
    void theStoredShape_dropsWhatDoesNotBelong() {
        JsonNode c = SceneContent.normalize(json("{'character':'Chica','contact':'L','prompt':' Habla ','x':1,"
                + "'messages':[{'text':'Miau','audioVersion':3}]}"));
        assertEquals(json("{'prompt':'Habla','explanation':'','character':'Chica',"
                + "'messages':[{'text':'Miau','audioId':null,'reply':null}]}"), c);
    }

    @Test
    void theLimitsOfAChatApply() {
        assertThrows(ActivityFullException.class,
                () -> scene(String.join(",", Collections.nCopies(11, "{'text':'a'}"))));
        assertThrows(IllegalArgumentException.class, () -> scene("{'text':'" + "a".repeat(301) + "'}"));
        assertThrows(IllegalArgumentException.class,
                () -> SceneContent.normalize(json("{'character':'Paula','prompt':'" + "a".repeat(301) + "'}")));
    }

    @Test
    void problemsAreThoseOfTheMessages_neverAContact() {
        assertEquals(List.of(new Problem(ProblemCode.NO_REPLY, -1)), SceneContent.problems(scene("")));
        assertEquals(List.of(new Problem(ProblemCode.EMPTY_MESSAGE, 0), new Problem(ProblemCode.OPTIONS, 1),
                        new Problem(ProblemCode.CORRECT, 1), new Problem(ProblemCode.ANSWERS, 2)),
                SceneContent.problems(scene("{'text':''},"
                        + "{'text':'a','reply':{'kind':'OPTIONS','options':['a','','c'],'correct':null}},"
                        + "{'text':'b','reply':{'kind':'TEXT','answers':[]}}")));
        assertTrue(SceneContent.isPlayable(scene(ASKS)));
        assertFalse(SceneContent.isPlayable(null));
        assertFalse(ChatContent.isPlayable(scene(ASKS)), "a chat needs a contact: never check a scene with its rule");
    }

    @Test
    void thePublicViewStopsAtTheFirstReply() {
        JsonNode stored = SceneContent.normalize(json("{'character':'Martin','prompt':'P','explanation':'SECRETO',"
                + "'messages':[{'text':'Hola'},{'text':'Soy Martin'}," + ASKS + ",{'text':'SECRETO'}]}"));
        JsonNode view = SceneContent.publicView(stored);
        assertEquals(Set.of("prompt", "character", "hasAudio", "opening"), fields(view));
        assertEquals("Martin", view.path("character").asText());
        assertEquals(3, view.path("opening").size());
        assertFalse(view.toString().contains("SECRETO"));
        assertFalse(view.toString().contains("correct"));
    }
}

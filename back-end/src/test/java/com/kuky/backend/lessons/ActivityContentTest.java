package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.ActivityContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

class ActivityContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final String ID = "11111111-1111-4111-8111-111111111111";
    private static final String ID2 = "22222222-2222-4222-8222-222222222222";

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    private static void rejects(String content) {
        assertThrows(IllegalArgumentException.class, () -> ActivityContent.normalize(json(content)));
    }

    private static PageBlock button(UUID id) throws Exception {
        return block(id, "BUTTON");
    }

    private static PageBlock block(UUID id, String type) throws Exception {
        return new PageBlock(id, UUID.randomUUID(), type, json("{}"), 0, Instant.now(),
                Instant.now(), null, null, 0, null);
    }

    @Test
    void validContentRoundTrips() throws Exception {
        JsonNode in = json("{\"prompt\":\"¿Cómo se dice dog?\",\"explanation\":\"perro = dog\","
                + "\"answerIds\":[\"" + ID + "\",\"" + ID2 + "\"],\"correctButtonId\":\"" + ID + "\"}");
        assertEquals(in, ActivityContent.normalize(in));
    }

    @Test
    void missingExplanationAndCorrectButtonBecomeEmptyAndNull() throws Exception {
        JsonNode out = ActivityContent.normalize(json("{\"prompt\":\"P\"}"));
        assertEquals("", out.get("explanation").asText());
        assertEquals(0, out.get("answerIds").size());
        assertTrue(out.get("correctButtonId").isNull());
        assertNull(ActivityContent.correctButtonId(out));
    }

    @Test
    void textIsTrimmedAndControlCharactersRemoved() throws Exception {
        JsonNode out = ActivityContent.normalize(
                json("{\"prompt\":\"  Hola\\u0000 mundo\\n\",\"explanation\":\" x \"}"));
        assertEquals("Hola mundo", out.get("prompt").asText());
        assertEquals("x", out.get("explanation").asText());
    }

    @Test
    void limits() throws Exception {
        ActivityContent.normalize(json("{\"prompt\":\"" + "a".repeat(300) + "\"}"));
        rejects("{\"prompt\":\"" + "a".repeat(301) + "\"}");
        assertEquals("", ActivityContent.normalize(json("{\"prompt\":\"   \"}")).get("prompt").asText());
        assertEquals("", ActivityContent.normalize(json("{}")).get("prompt").asText());
        ActivityContent.normalize(json("{\"prompt\":\"P\",\"explanation\":\"" + "e".repeat(300) + "\"}"));
        rejects("{\"prompt\":\"P\",\"explanation\":\"" + "e".repeat(301) + "\"}");
        rejects("{\"prompt\":\"P\",\"explanation\":5}");
    }

    @Test
    void correctButtonIdMustBeAUuidOrNull() throws Exception {
        rejects("{\"prompt\":\"P\",\"correctButtonId\":\"nope\"}");
        rejects("{\"prompt\":\"P\",\"correctButtonId\":3}");
        assertTrue(ActivityContent.normalize(json("{\"prompt\":\"P\",\"correctButtonId\":null}"))
                .get("correctButtonId").isNull());
    }

    @Test
    void soundOnCorrect_isKeptOnlyWhenOn_andTravelsToVisitorsWithoutTheAnswer() throws Exception {
        JsonNode on = ActivityContent.normalize(json("{\"prompt\":\"P\",\"answerIds\":[\"" + ID
                + "\"],\"correctButtonId\":\"" + ID + "\",\"soundOnCorrect\":true}"));
        assertTrue(on.get("soundOnCorrect").asBoolean());
        assertFalse(ActivityContent.normalize(json("{\"soundOnCorrect\":false}")).has("soundOnCorrect"));
        PageBlock block = new PageBlock(UUID.randomUUID(), UUID.randomUUID(), "ACTIVITY", on, 0, Instant.now(),
                Instant.now(), null, null, 0, null);
        assertEquals(json("{\"prompt\":\"P\",\"soundOnCorrect\":true}"), block.publicContent());
    }

    @Test
    void extraKeysAreDropped_andMarkupKeptVerbatim() throws Exception {
        JsonNode out = ActivityContent.normalize(
                json("{\"prompt\":\"<b>x</b>\",\"options\":[\"a\"],\"correctIndex\":1,\"x\":1}"));
        assertEquals(json("{\"prompt\":\"<b>x</b>\",\"explanation\":\"\",\"answerIds\":[],\"correctButtonId\":null}"), out);
    }

    @Test
    void nullContentIsRejected() {
        assertThrows(IllegalArgumentException.class, () -> ActivityContent.normalize(null));
    }

    @Test
    void answerIdsAreValidated() throws Exception {
        rejects("{\"answerIds\":\"x\"}");
        rejects("{\"answerIds\":[3]}");
        rejects("{\"answerIds\":[\"nope\"]}");
        rejects("{\"answerIds\":[\"" + ID + "\",\"" + ID + "\"]}");
        assertEquals(0, ActivityContent.normalize(json("{\"answerIds\":null}")).get("answerIds").size());
        String five = "[\"" + UUID.randomUUID() + "\",\"" + UUID.randomUUID() + "\",\"" + UUID.randomUUID()
                + "\",\"" + UUID.randomUUID() + "\",\"" + UUID.randomUUID() + "\"]";
        assertThrows(com.kuky.backend.lessons.exception.ActivityFullException.class,
                () -> ActivityContent.normalize(json("{\"answerIds\":" + five + "}")));
    }

    @Test
    void isPlayableNeedsTwoLinkedAnswersAndAChosenCorrectOne() throws Exception {
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        JsonNode correctA = json("{\"prompt\":\"P\",\"correctButtonId\":\"" + a + "\"}");
        JsonNode none = json("{\"prompt\":\"P\",\"correctButtonId\":null}");
        JsonNode stranger = json("{\"prompt\":\"P\",\"correctButtonId\":\"" + ID + "\"}");
        assertTrue(ActivityContent.isPlayable(correctA, List.of(a, b)));
        assertFalse(ActivityContent.isPlayable(correctA, List.of(a)));
        assertFalse(ActivityContent.isPlayable(none, List.of(a, b)));
        assertFalse(ActivityContent.isPlayable(stranger, List.of(a, b)));
    }

    @Test
    void existingAnswersKeepOrder_andDropMissingOrNonButtons() throws Exception {
        UUID a = UUID.randomUUID();
        UUID b = UUID.randomUUID();
        UUID gone = UUID.randomUUID();
        JsonNode stored = json("{\"answerIds\":[\"" + b + "\",\"" + gone + "\",\"" + a + "\"]}");
        assertEquals(List.of(b, a), ActivityContent.existingAnswers(stored, List.of(button(a), button(b))));
        assertEquals(List.of(UUID.fromString(ID)), ActivityContent.answerIds(json("{\"answerIds\":[\"" + ID + "\"]}")));
    }

    /** Spec 088: images count as answers too, mixed with buttons; other block types never do. */
    @Test
    void existingAnswersKeepImagesAndButtons_andDropOtherTypes() throws Exception {
        UUID img1 = UUID.randomUUID();
        UUID btn = UUID.randomUUID();
        UUID img2 = UUID.randomUUID();
        UUID text = UUID.randomUUID();
        UUID input = UUID.randomUUID();
        UUID card = UUID.randomUUID();
        UUID group = UUID.randomUUID();
        JsonNode stored = json("{\"answerIds\":[\"" + img1 + "\",\"" + text + "\",\"" + btn + "\",\""
                + input + "\",\"" + card + "\",\"" + group + "\",\"" + img2 + "\"]}");
        List<PageBlock> page = List.of(block(img1, "IMAGE"), button(btn), block(img2, "IMAGE"),
                block(text, "TEXT"), block(input, "TEXT_INPUT"), block(card, "FLIP_CARD"), block(group, "GROUP"));
        assertEquals(List.of(img1, btn, img2), ActivityContent.existingAnswers(stored, page));
    }

    @Test
    void isPlayableWithImageAnswers() throws Exception {
        UUID img1 = UUID.randomUUID();
        UUID img2 = UUID.randomUUID();
        UUID btn = UUID.randomUUID();
        JsonNode twoImages = json("{\"answerIds\":[\"" + img1 + "\",\"" + img2 + "\"],\"correctButtonId\":\"" + img2 + "\"}");
        assertTrue(ActivityContent.isPlayable(twoImages, ActivityContent.existingAnswers(twoImages,
                List.of(block(img1, "IMAGE"), block(img2, "IMAGE")))));
        JsonNode mixed = json("{\"answerIds\":[\"" + btn + "\",\"" + img1 + "\"],\"correctButtonId\":\"" + img1 + "\"}");
        assertTrue(ActivityContent.isPlayable(mixed, ActivityContent.existingAnswers(mixed,
                List.of(button(btn), block(img1, "IMAGE")))));
        // The correct image no longer exists on the page: not playable.
        assertFalse(ActivityContent.isPlayable(twoImages, ActivityContent.existingAnswers(twoImages,
                List.of(block(img1, "IMAGE"), button(btn)))));
    }
}

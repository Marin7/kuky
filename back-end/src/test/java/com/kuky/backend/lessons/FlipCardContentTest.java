package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.PageBlock;
import com.kuky.backend.lessons.service.FlipCardContent;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FlipCardContentTest {

    private static final ObjectMapper M = new ObjectMapper();
    private static final UUID IMG_A = UUID.randomUUID();
    private static final UUID IMG_B = UUID.randomUUID();

    private static JsonNode json(String s) {
        try {
            return M.readTree(s.replace('\'', '"'));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private static FlipCardContent.Normalized ok(String s) {
        return FlipCardContent.normalize(json(s), false);
    }

    private static void bad(String s) {
        assertThrows(IllegalArgumentException.class, () -> FlipCardContent.normalize(json(s), false));
    }

    private static String repeat(int n) {
        return "a".repeat(n);
    }

    @Test
    void iconFrontAndTextBack() {
        var n = ok("{'front':{'kind':'ICON','icon':'star','label':' ¿Qué es? '},"
                + "'back':{'kind':'TEXT','text':' Un verbo '},'color':'blue','size':'SMALL'}");
        assertEquals(json("{'front':{'kind':'ICON','icon':'star','label':'¿Qué es?'},"
                + "'back':{'kind':'TEXT','text':'Un verbo'},'color':'blue','size':'SMALL'}"), n.content());
        assertNull(n.frontImageId());
        assertNull(n.backImageId());
    }

    @Test
    void imageFrontAndImageBack_idsReturnedNotStored() {
        var n = ok("{'front':{'kind':'IMAGE','imageId':'" + IMG_A + "','alt':'Un gato','label':''},"
                + "'back':{'kind':'IMAGE','imageId':'" + IMG_B + "','alt':'El gato'}}");
        assertEquals(IMG_A, n.frontImageId());
        assertEquals(IMG_B, n.backImageId());
        assertFalse(n.content().path("front").has("imageId"));
        assertFalse(n.content().path("back").has("imageId"));
        assertEquals("Un gato", n.content().path("front").path("alt").asText());
        assertEquals("El gato", n.content().path("back").path("alt").asText());
    }

    @Test
    void colorAndSizeDefaultWhenMissing_iconDefaultsToLightbulb() {
        var n = ok("{'front':{'kind':'ICON'},'back':{'kind':'TEXT','text':'x'}}");
        assertEquals("primary", n.content().path("color").asText());
        assertEquals("MEDIUM", n.content().path("size").asText());
        assertEquals("lightbulb", n.content().path("front").path("icon").asText());
        assertEquals("", n.content().path("front").path("label").asText());
    }

    @Test
    void unknownValuesAreRefused() {
        bad("{'front':{'kind':'EMOJI'},'back':{'kind':'TEXT','text':'x'}}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'VIDEO'}}");
        bad("{'front':{'kind':'ICON','icon':'rocket'},'back':{'kind':'TEXT','text':'x'}}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'TEXT','text':'x'},'color':'purple'}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'TEXT','text':'x'},'size':'HUGE'}");
        bad("{'front':{'kind':'ICON'}}");
        bad("{'back':{'kind':'TEXT','text':'x'}}");
    }

    @Test
    void lengthLimits() {
        ok("{'front':{'kind':'ICON','label':'" + repeat(60) + "'},'back':{'kind':'TEXT','text':'" + repeat(120) + "'}}");
        bad("{'front':{'kind':'ICON','label':'" + repeat(61) + "'},'back':{'kind':'TEXT','text':'x'}}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'TEXT','text':'" + repeat(121) + "'}}");
        ok("{'front':{'kind':'IMAGE','imageId':'" + IMG_A + "','alt':'" + repeat(200) + "'},'back':{'kind':'TEXT','text':'x'}}");
        bad("{'front':{'kind':'IMAGE','imageId':'" + IMG_A + "','alt':'" + repeat(201) + "'},'back':{'kind':'TEXT','text':'x'}}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'IMAGE','imageId':'" + IMG_B + "','alt':'" + repeat(201) + "'}}");
    }

    @Test
    void emptyBackTextOnlyWhenAllowed() {
        bad("{'front':{'kind':'ICON'},'back':{'kind':'TEXT','text':'   '}}");
        var n = FlipCardContent.normalize(json("{'front':{'kind':'ICON'},'back':{'kind':'TEXT','text':''}}"), true);
        assertEquals("", n.content().path("back").path("text").asText());
    }

    @Test
    void imageSideNeedsAValidImageId() {
        bad("{'front':{'kind':'IMAGE'},'back':{'kind':'TEXT','text':'x'}}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'IMAGE','imageId':''}}");
        bad("{'front':{'kind':'ICON'},'back':{'kind':'IMAGE','imageId':'not-a-uuid'}}");
    }

    @Test
    void iconOrTextSideDropsAnImageIdAndStrayFields() {
        var n = ok("{'front':{'kind':'ICON','icon':'eye','imageId':'" + IMG_A + "','alt':'x','extra':1},"
                + "'back':{'kind':'TEXT','text':'hola','imageId':'" + IMG_B + "','alt':'y'},'extra':true}");
        assertNull(n.frontImageId());
        assertNull(n.backImageId());
        assertEquals(json("{'front':{'kind':'ICON','icon':'eye','label':''},'back':{'kind':'TEXT','text':'hola'},"
                + "'color':'primary','size':'MEDIUM'}"), n.content());
    }

    @Test
    void controlCharactersAreStripped() {
        var n = ok("{'front':{'kind':'ICON','label':'a\\u0007b'},'back':{'kind':'TEXT','text':'uno\\ndos'}}");
        assertEquals("ab", n.content().path("front").path("label").asText());
        assertEquals("uno dos", n.content().path("back").path("text").asText());
    }

    private static PageBlock card(String content, UUID front, UUID back) {
        return new PageBlock(UUID.randomUUID(), UUID.randomUUID(), "FLIP_CARD", json(content), 0,
                Instant.now(), Instant.now(), null, null, 0, null, front, 1, back, 1);
    }

    @Test
    void completeness() {
        assertTrue(FlipCardContent.isComplete(card(
                "{'front':{'kind':'ICON','icon':'star'},'back':{'kind':'TEXT','text':'x'}}", null, null)));
        assertFalse(FlipCardContent.isComplete(card(
                "{'front':{'kind':'ICON','icon':'star'},'back':{'kind':'TEXT','text':''}}", null, null)));
        assertTrue(FlipCardContent.isComplete(card(
                "{'front':{'kind':'IMAGE'},'back':{'kind':'IMAGE'}}", IMG_A, IMG_B)));
        assertFalse(FlipCardContent.isComplete(card(
                "{'front':{'kind':'IMAGE'},'back':{'kind':'TEXT','text':'x'}}", null, null)));
        assertFalse(FlipCardContent.isComplete(card(
                "{'front':{'kind':'ICON'},'back':{'kind':'IMAGE'}}", null, null)));
    }
}

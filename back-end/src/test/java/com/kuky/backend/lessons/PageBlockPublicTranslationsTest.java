package com.kuky.backend.lessons;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.PageBlock;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.UUID;

/** Spec 082: an activity's explanation translations never reach the public lesson JSON. */
class PageBlockPublicTranslationsTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s.replace('\'', '"'));
    }

    private static PageBlock block(String type, String translations) throws Exception {
        return new PageBlock(UUID.randomUUID(), UUID.randomUUID(), type, json("{}"), 0,
                Instant.now(), Instant.now(), null, null, 0, null, null, null, null, null, null, null,
                translations == null ? null : json(translations));
    }

    @Test
    void activitiesKeepOnlyThePrompt() throws Exception {
        for (String type : new String[]{"ACTIVITY", "FILL_ANSWER", "MULTI_BLANK", "MATCHING", "DRAG_DROP_LINKED"}) {
            PageBlock b = block(type, "{'ro':{'prompt':'Ce?','explanation':'Pentru că'},"
                    + "'en':{'explanation':'Because'}}");
            JsonNode pub = b.publicTranslations();
            assertEquals(json("{'ro':{'prompt':'Ce?'}}"), pub, type);
            assertFalse(pub.toString().contains("explanation"), type);
            // The teacher still gets everything.
            assertEquals("Because", b.translations().path("en").path("explanation").asText(), type);
        }
    }

    @Test
    void explanationOnlyActivityHasNoPublicTranslations() throws Exception {
        assertNull(block("ACTIVITY", "{'ro':{'explanation':'Pentru că'}}").publicTranslations());
    }

    @Test
    void textAndFlipCardsAreNotSecret() throws Exception {
        String text = "{'ro':{'doc':{'type':'doc','content':[]}}}";
        assertEquals(json(text), block("TEXT", text).publicTranslations());
        String card = "{'en':{'label':'Hint','text':'the sky'}}";
        assertEquals(json(card), block("FLIP_CARD", card).publicTranslations());
    }

    @Test
    void otherTypesAndMissingTranslationsGiveNull() throws Exception {
        assertNull(block("BUTTON", "{'ro':{'label':'Buton'}}").publicTranslations());
        assertNull(block("TEXT", null).publicTranslations());
    }
}

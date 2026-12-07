package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.service.BlockAudio;
import org.junit.jupiter.api.Test;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class BlockAudioTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static JsonNode json(String s) throws Exception {
        return M.readTree(s);
    }

    @Test
    void absentOrNullMeansNoAudio() throws Exception {
        assertNull(BlockAudio.idOf(json("{\"label\":\"Hola\"}")));
        assertNull(BlockAudio.idOf(json("{\"audioId\":null}")));
        assertNull(BlockAudio.idOf(null));
    }

    @Test
    void readsAValidId() throws Exception {
        UUID id = UUID.randomUUID();
        assertEquals(id, BlockAudio.idOf(json("{\"audioId\":\"" + id + "\"}")));
    }

    @Test
    void rejectsAnythingThatIsNotAUuidString() {
        for (String bad : new String[]{"1", "{}", "[]", "true", "\"\"", "\"not-a-uuid\""}) {
            assertThrows(IllegalArgumentException.class,
                    () -> BlockAudio.idOf(json("{\"audioId\":" + bad + "}")), bad);
        }
    }

    @Test
    void onlyButtonsAndFlipCardsTakeAudio() {
        assertTrue(BlockAudio.accepts("BUTTON"));
        assertTrue(BlockAudio.accepts("FLIP_CARD"));
        for (String type : new String[]{"TEXT", "IMAGE", "TEXT_INPUT", "GROUP", "ACTIVITY", "MATCHING"}) {
            assertFalse(BlockAudio.accepts(type), type);
        }
    }
}

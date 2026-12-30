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
    void onlyItemsLearnersUseTakeAudio() {
        for (String type : new String[]{"BUTTON", "FLIP_CARD", "TEXT", "IMAGE", "TEXT_INPUT"}) {
            assertTrue(BlockAudio.accepts(type), type);
        }
        for (String type : new String[]{"GROUP", "ACTIVITY", "MATCHING", "SORT"}) {
            assertFalse(BlockAudio.accepts(type), type);
        }
    }
}

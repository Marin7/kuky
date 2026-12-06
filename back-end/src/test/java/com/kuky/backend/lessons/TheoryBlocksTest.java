package com.kuky.backend.lessons;

import com.kuky.backend.lessons.service.TheoryBlocks;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TheoryBlocksTest {

    private static final List<String> ALL = List.of("TEXT", "IMAGE", "GROUP", "BUTTON", "TEXT_INPUT",
            "ACTIVITY", "FILL_ANSWER", "DRAG_DROP_LINKED", "MULTI_BLANK", "MATCHING");

    @Test
    void topLevelAllowsOnlyReadingBlocks() {
        assertEquals(List.of("TEXT", "IMAGE", "GROUP"),
                ALL.stream().filter(t -> TheoryBlocks.isAllowed(t, null)).toList());
    }

    @Test
    void groupChildrenAllowOnlyTextAndImages() {
        assertEquals(List.of("TEXT", "IMAGE"),
                ALL.stream().filter(t -> TheoryBlocks.isAllowed(t, "GROUP")).toList());
    }

    @Test
    void nothingGoesInsideAnActivityOrOtherBlocks() {
        assertFalse(TheoryBlocks.isAllowed("BUTTON", "ACTIVITY"));
        assertFalse(TheoryBlocks.isAllowed("TEXT", "TEXT"));
        assertTrue(TheoryBlocks.isAllowed("TEXT", "GROUP"));
    }
}

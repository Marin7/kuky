package com.kuky.backend.lessons;

import com.kuky.backend.lessons.service.TheoryBlocks;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class TheoryBlocksTest {

    private static final List<String> ALL = List.of("TEXT", "IMAGE", "GROUP", "BUTTON", "TEXT_INPUT",
            "ACTIVITY", "FILL_ANSWER", "DRAG_DROP_LINKED", "MULTI_BLANK", "MATCHING", "FLIP_CARD", "SORT",
            "CLASSIFY", "FIND_ERRORS", "CHAT", "SCENE");

    @Test
    void topLevelAllowsOnlyReadingBlocks() {
        assertEquals(List.of("TEXT", "IMAGE", "GROUP", "FLIP_CARD"),
                ALL.stream().filter(t -> TheoryBlocks.isAllowed(t, null)).toList());
    }

    @Test
    void groupChildrenAllowOnlyTextImagesAndFlipCards() {
        assertEquals(List.of("TEXT", "IMAGE", "FLIP_CARD"),
                ALL.stream().filter(t -> TheoryBlocks.isAllowed(t, "GROUP")).toList());
    }

    @Test
    void nothingGoesInsideAnActivityOrOtherBlocks() {
        assertFalse(TheoryBlocks.isAllowed("BUTTON", "ACTIVITY"));
        assertFalse(TheoryBlocks.isAllowed("TEXT", "TEXT"));
        assertTrue(TheoryBlocks.isAllowed("TEXT", "GROUP"));
    }
}

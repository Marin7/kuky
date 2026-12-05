package com.kuky.backend.lessons;

import com.kuky.backend.lessons.service.PageLayout;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class PageLayoutTest {

    private final UUID a = UUID.randomUUID();
    private final UUID b = UUID.randomUUID();
    private final UUID c = UUID.randomUUID();
    private final UUID d = UUID.randomUUID();

    @Test
    void maxPerRow_isThree() {
        assertEquals(3, PageLayout.MAX_PER_ROW);
    }

    @Test
    void singleBlockRows_accepted() {
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(c), List.of(a), List.of(b)), Set.of(a, b, c)));
    }

    @Test
    void rowsOfTwoAndThree_accepted() {
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b), List.of(c)), Set.of(a, b, c)));
        assertDoesNotThrow(() -> PageLayout.validate(
                List.of(List.of(a, b, c)), Set.of(a, b, c)));
    }

    @Test
    void emptyPage_acceptsNoRows() {
        assertDoesNotThrow(() -> PageLayout.validate(List.of(), Set.of()));
    }

    @Test
    void emptyRowsListForNonEmptyPage_rejected() {
        assertThrows(IllegalArgumentException.class,
                () -> PageLayout.validate(List.of(), Set.of(a)));
    }

    @Test
    void emptyRow_rejected() {
        assertThrows(IllegalArgumentException.class,
                () -> PageLayout.validate(List.of(List.of(a), List.of()), Set.of(a)));
    }

    @Test
    void rowOfFour_rejected() {
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a, b, c, d)), Set.of(a, b, c, d)));
    }

    @Test
    void repeatedId_rejected() {
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a, a)), Set.of(a)));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a), List.of(a), List.of(b)), Set.of(a, b)));
    }

    @Test
    void missingOrUnknownId_rejected() {
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a)), Set.of(a, b)));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a), List.of(UUID.randomUUID())), Set.of(a, b)));
        assertThrows(IllegalArgumentException.class, () -> PageLayout.validate(
                List.of(List.of(a, b)), Set.of(a)));
    }
}

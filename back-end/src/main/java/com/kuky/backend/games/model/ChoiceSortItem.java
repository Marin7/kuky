package com.kuky.backend.games.model;

import java.util.UUID;

/**
 * One item of a choice-sort set (specs 093, 094): the text (a noun, or a sentence with one gap), the
 * choice it takes (one of the set's {@link SortKind#choices()}), an optional hint shown with the item
 * ({@code ""} = none), an optional note shown with the answer and, for a sentence, the two conjugated
 * verbs offered to the learner ({@code "es"} / {@code "está"}; {@code ""} for a noun). Which of the
 * two is right is the choice, which is the answer.
 */
public record ChoiceSortItem(UUID id, String text, String choice, String hint, String note,
                             String serForm, String estarForm) {

    /** The conjugated verb that fills the gap: the form of the right choice. */
    public String form() {
        return "ESTAR".equals(choice) ? estarForm : serForm;
    }
}

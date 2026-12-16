package com.kuky.backend.games.model;

import java.util.UUID;

/**
 * One item of a choice-sort set (specs 093, 094): the text (a noun, or a sentence with one gap), the
 * choice it takes (one of the set's {@link SortKind#choices()}), an optional hint shown with the item
 * ({@code ""} = none), an optional note shown with the answer and, for a sentence, the conjugated form
 * that fills the gap ({@code "está"}; {@code ""} for a noun). Like the choice, the form is part of the answer.
 */
public record ChoiceSortItem(UUID id, String text, String choice, String hint, String note,
                             String form) {
}

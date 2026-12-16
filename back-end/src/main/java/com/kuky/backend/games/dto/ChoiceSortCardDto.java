package com.kuky.backend.games.dto;

import java.util.UUID;

/**
 * An item as it flies in: its text, hint and, for a sentence, the two verbs to choose from — never
 * which one is right, nor the note (specs 093, 094).
 */
public record ChoiceSortCardDto(UUID id, String text, String hint, String serForm, String estarForm) {
}

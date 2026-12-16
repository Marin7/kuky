package com.kuky.backend.games.dto;

import java.util.UUID;

/** An item as it flies in: its text and hint — never the choice nor the note (specs 093, 094). */
public record ChoiceSortCardDto(UUID id, String text, String hint) {
}

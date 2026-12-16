package com.kuky.backend.games.dto;

import java.util.UUID;

/** A word as it flies in: the noun and its hint — never the article nor the note (spec 093). */
public record GenderSortWordCardDto(UUID id, String word, String hint) {
}

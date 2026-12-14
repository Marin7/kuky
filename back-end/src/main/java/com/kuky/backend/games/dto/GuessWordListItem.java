package com.kuky.backend.games.dto;

import java.util.UUID;

/** A word as players see it in the list: never the word nor its description. */
public record GuessWordListItem(UUID id, int number, int letterCount) {
}

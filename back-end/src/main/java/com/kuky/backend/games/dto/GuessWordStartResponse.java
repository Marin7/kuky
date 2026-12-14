package com.kuky.backend.games.dto;

import java.util.List;
import java.util.UUID;

/** The start of a round: the clue and the hidden layout — never the word. */
public record GuessWordStartResponse(UUID id, int number, int total, String description,
                                     List<TileDto> tiles, int maxLives, String version) {
}

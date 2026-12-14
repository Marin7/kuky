package com.kuky.backend.games.dto;

import java.util.List;
import java.util.UUID;

/** The start of a game: the clues of every letter in play — never a word. */
public record LetterWheelStartResponse(UUID id, int number, int total, String topic,
                                       List<WheelClueDto> letters, String version) {
}

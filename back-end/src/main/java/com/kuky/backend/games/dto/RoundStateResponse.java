package com.kuky.backend.games.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * The state of a round. {@code word} and {@code found} are absent while {@code status} is
 * {@code PLAYING}: the word never reaches the player before the round ends (FR-013).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RoundStateResponse(String status, List<TileDto> tiles, List<Boolean> found, String word,
                                 List<TriedLetterDto> tried, List<String> wrongWords, int livesLeft,
                                 int maxLives, LastMoveDto lastMove) {
}

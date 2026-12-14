package com.kuky.backend.games.dto;

/** One letter of a wheel at the start of a game: the clue and its hint — never the word. */
public record WheelClueDto(String letter, String mode, String clue) {
}

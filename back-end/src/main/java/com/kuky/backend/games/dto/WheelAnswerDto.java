package com.kuky.backend.games.dto;

/** One answer of a game: the letter and the text typed (checked by LetterWheelRules). */
public record WheelAnswerDto(String letter, String answer) {
}

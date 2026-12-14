package com.kuky.backend.games.dto;

/** One move: exactly one of {@code letter} or {@code word} (checked by GuessWordRules). */
public record MoveDto(String letter, String word) {
}

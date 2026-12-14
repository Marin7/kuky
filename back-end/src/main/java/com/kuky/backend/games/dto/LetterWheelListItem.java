package com.kuky.backend.games.dto;

import java.util.UUID;

/** A wheel as players see it in the list: never a word nor a clue. */
public record LetterWheelListItem(UUID id, int number, String topic, int letterCount) {
}

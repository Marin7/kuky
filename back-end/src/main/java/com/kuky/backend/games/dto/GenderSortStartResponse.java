package com.kuky.backend.games.dto;

import java.util.List;
import java.util.UUID;

/** The start of a round: the word cards in the teacher's order (the browser shuffles them). */
public record GenderSortStartResponse(UUID id, int number, int total, String topic,
                                      List<GenderSortWordCardDto> words, String version) {
}

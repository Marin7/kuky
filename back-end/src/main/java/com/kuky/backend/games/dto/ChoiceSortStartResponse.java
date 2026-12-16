package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.SortKind;

import java.util.List;
import java.util.UUID;

/** The start of a round: the item cards in the teacher's order (the browser shuffles them). */
public record ChoiceSortStartResponse(UUID id, SortKind kind, int number, int total, String topic,
                                      List<ChoiceSortCardDto> items, String version) {
}

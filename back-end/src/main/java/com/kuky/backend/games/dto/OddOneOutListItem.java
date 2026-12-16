package com.kuky.backend.games.dto;

import java.util.UUID;

/** A set in the players' list (spec 095): never an item. */
public record OddOneOutListItem(UUID id, int number, String topic, int groupCount) {
}

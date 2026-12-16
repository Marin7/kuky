package com.kuky.backend.games.dto;

import java.util.UUID;

/** A set as players see it in a game's list (specs 093, 094): never an item text nor a choice. */
public record ChoiceSortListItem(UUID id, int number, String topic, int itemCount) {
}

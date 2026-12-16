package com.kuky.backend.games.dto;

import java.util.UUID;

/** A word set as players see it in the list (spec 093): never a word nor an article. */
public record GenderSortListItem(UUID id, int number, String topic, int wordCount) {
}

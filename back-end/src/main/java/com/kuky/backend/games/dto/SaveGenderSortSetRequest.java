package com.kuky.backend.games.dto;

import java.util.List;

/** Create or replace a word set; validated by GenderSortRules (→ 422 naming the row). */
public record SaveGenderSortSetRequest(String topic, List<GenderSortWordDto> words) {
}

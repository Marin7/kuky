package com.kuky.backend.games.dto;

import java.util.List;

/**
 * Create or replace a set; the kind comes from the path, never from the body. Validated by
 * ChoiceSortRules (→ 422 naming the row).
 */
public record SaveChoiceSortSetRequest(String topic, List<ChoiceSortItemDto> items) {
}

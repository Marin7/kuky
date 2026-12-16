package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.ChoiceSortSet;
import com.kuky.backend.games.model.SortKind;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ChoiceSortAdminResponse(UUID id, SortKind kind, int position, String topic, int itemCount,
                                      List<ChoiceSortItemDto> items, Instant updatedAt) {

    public static ChoiceSortAdminResponse of(ChoiceSortSet s) {
        return new ChoiceSortAdminResponse(s.id(), s.kind(), s.displayOrder() + 1, s.topic(), s.items().size(),
                s.items().stream().map(ChoiceSortItemDto::of).toList(), s.updatedAt());
    }
}

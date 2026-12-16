package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.GenderSortSet;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record GenderSortAdminResponse(UUID id, int position, String topic, int wordCount,
                                      List<GenderSortWordDto> words, Instant updatedAt) {

    public static GenderSortAdminResponse of(GenderSortSet s) {
        return new GenderSortAdminResponse(s.id(), s.displayOrder() + 1, s.topic(), s.words().size(),
                s.words().stream().map(GenderSortWordDto::of).toList(), s.updatedAt());
    }
}

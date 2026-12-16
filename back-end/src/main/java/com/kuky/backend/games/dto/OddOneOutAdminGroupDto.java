package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.OddOneOutGroup;
import java.util.List;
import java.util.UUID;

public record OddOneOutAdminGroupDto(UUID id, List<OddOneOutItemDto> items, int intruderIndex,
                                     String explanation) {

    public static OddOneOutAdminGroupDto of(OddOneOutGroup g) {
        return new OddOneOutAdminGroupDto(g.id(), g.items().stream().map(OddOneOutItemDto::of).toList(),
                g.intruderIndex(), g.explanation());
    }
}

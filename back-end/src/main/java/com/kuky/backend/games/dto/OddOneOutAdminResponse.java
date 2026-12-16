package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.OddOneOutSet;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OddOneOutAdminResponse(UUID id, int position, String topic, int groupCount,
                                     List<OddOneOutAdminGroupDto> groups, Instant updatedAt) {

    public static OddOneOutAdminResponse of(OddOneOutSet s) {
        return new OddOneOutAdminResponse(s.id(), s.displayOrder() + 1, s.topic(), s.groups().size(),
                s.groups().stream().map(OddOneOutAdminGroupDto::of).toList(), s.updatedAt());
    }
}

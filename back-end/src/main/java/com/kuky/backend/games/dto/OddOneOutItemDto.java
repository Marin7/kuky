package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.OddOneOutItem;
import java.util.UUID;

public record OddOneOutItemDto(UUID id, String text) {

    public static OddOneOutItemDto of(OddOneOutItem i) {
        return new OddOneOutItemDto(i.id(), i.text());
    }
}

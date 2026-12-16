package com.kuky.backend.games.dto;

import java.util.List;
import java.util.UUID;

/** A group as a player receives it: never the intruder or the explanation (spec 095). */
public record OddOneOutGroupCardDto(UUID id, List<OddOneOutItemDto> items) {
}

package com.kuky.backend.games.dto;

import java.util.List;

/** A group as sent by the teacher; the intruder is named by its position (0–3). */
public record OddOneOutGroupDto(String id, List<OddOneOutItemInputDto> items, Integer intruderIndex,
                                String explanation) {
}

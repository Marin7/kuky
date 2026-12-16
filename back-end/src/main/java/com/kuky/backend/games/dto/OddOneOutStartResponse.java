package com.kuky.backend.games.dto;

import java.util.List;
import java.util.UUID;

public record OddOneOutStartResponse(UUID id, int number, int total, String topic,
                                     List<OddOneOutGroupCardDto> groups, String version) {
}

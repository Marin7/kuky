package com.kuky.backend.games.dto;

import java.util.List;

/** Create or replace a set. Validated by OddOneOutRules (→ 422 naming the group). */
public record SaveOddOneOutSetRequest(String topic, List<OddOneOutGroupDto> groups) {
}

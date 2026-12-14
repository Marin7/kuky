package com.kuky.backend.games.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record LastMoveDto(String type, String letter, Integer occurrences, Boolean correct) {
}

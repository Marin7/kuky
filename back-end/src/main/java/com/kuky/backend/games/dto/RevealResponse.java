package com.kuky.backend.games.dto;

import java.util.List;

/** Every word's article and note, in the teacher's order; sent only when a round ends. */
public record RevealResponse(List<RevealedWordDto> words) {
}

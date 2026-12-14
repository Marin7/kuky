package com.kuky.backend.games.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.kuky.backend.games.service.GuessWordRules;

/** One position of the word: {@code char} is null while a letter is hidden and for separators. */
public record TileDto(String kind, @JsonProperty("char") String ch) {

    public static TileDto of(GuessWordRules.Tile t) {
        return new TileDto(t.kind().name(), t.ch() == null ? null : String.valueOf(t.ch()));
    }
}

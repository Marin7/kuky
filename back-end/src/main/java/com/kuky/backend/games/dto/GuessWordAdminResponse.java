package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.GuessWord;
import com.kuky.backend.games.service.GuessWordRules;

import java.time.Instant;
import java.util.UUID;

public record GuessWordAdminResponse(UUID id, int position, String word, String description,
                                     int letterCount, Instant updatedAt) {

    public static GuessWordAdminResponse of(GuessWord w) {
        return new GuessWordAdminResponse(w.id(), w.displayOrder() + 1, w.word(), w.description(),
                GuessWordRules.letterCount(w.word()), w.updatedAt());
    }
}

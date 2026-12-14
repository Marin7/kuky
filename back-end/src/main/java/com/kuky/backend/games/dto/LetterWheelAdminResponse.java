package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.LetterWheel;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record LetterWheelAdminResponse(UUID id, int position, String topic, int letterCount,
                                       List<WheelLetterDto> letters, Instant updatedAt) {

    public static LetterWheelAdminResponse of(LetterWheel w) {
        return new LetterWheelAdminResponse(w.id(), w.displayOrder() + 1, w.topic(), w.letters().size(),
                w.letters().stream().map(WheelLetterDto::of).toList(), w.updatedAt());
    }
}

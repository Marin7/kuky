package com.kuky.backend.games.dto;

import java.util.List;

/** The state of a game: {@code status} is PLAYING or FINISHED. */
public record WheelStateResponse(String status, List<WheelLetterStateDto> letters, int right,
                                 int wrong, int pending) {
}

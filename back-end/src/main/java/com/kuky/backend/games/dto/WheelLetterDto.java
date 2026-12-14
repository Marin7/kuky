package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.WheelLetter;

import java.util.List;

/**
 * One letter of a wheel as the teacher edits it (an unknown {@code mode} is a 400).
 * {@code alternatives} are the other accepted answers besides {@code word}; missing = none.
 */
public record WheelLetterDto(String letter, WheelLetter.Mode mode, String word, String clue,
                             List<String> alternatives) {

    public static WheelLetterDto of(WheelLetter l) {
        return new WheelLetterDto(String.valueOf(l.letter()), l.mode(), l.word(), l.clue(), l.alternatives());
    }
}

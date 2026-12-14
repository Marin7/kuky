package com.kuky.backend.games.model;

import java.util.List;

/**
 * One letter of a "La rueda de letras" wheel (spec 092): the letter, whether its word starts with
 * or contains it, the word (normalized, upper-case — the main accepted answer, the one shown to
 * players), up to {@code LetterWheelRules.ALTERNATIVES_MAX} other accepted answers (normalized the
 * same way, never null) and its clue.
 */
public record WheelLetter(char letter, Mode mode, String word, String clue, List<String> alternatives) {

    public enum Mode { STARTS, CONTAINS }

    public WheelLetter {
        alternatives = alternatives == null ? List.of() : List.copyOf(alternatives);
    }

    /** A letter with no other accepted answers. */
    public WheelLetter(char letter, Mode mode, String word, String clue) {
        this(letter, mode, word, clue, List.of());
    }
}

package com.kuky.backend.games.exception;

/** The wheel was edited by the teacher after the game started (stale {@code version}). */
public class LetterWheelChangedException extends RuntimeException {
    public LetterWheelChangedException() {
        super("Esta rueda ha cambiado.");
    }
}

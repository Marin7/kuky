package com.kuky.backend.games.exception;

/** The word was edited by the teacher after the round started (stale {@code version}). */
public class GuessWordChangedException extends RuntimeException {
    public GuessWordChangedException() {
        super("Esta palabra ha cambiado. Empieza una nueva ronda.");
    }
}

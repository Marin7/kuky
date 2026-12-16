package com.kuky.backend.games.exception;

/** The set was edited by the teacher after the round started (stale {@code version}). */
public class ChoiceSortSetChangedException extends RuntimeException {
    public ChoiceSortSetChangedException() {
        super("Esta lista ha cambiado.");
    }
}

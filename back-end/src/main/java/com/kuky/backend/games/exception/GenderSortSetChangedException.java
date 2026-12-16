package com.kuky.backend.games.exception;

/** The word set was edited by the teacher after the round started (stale {@code version}). */
public class GenderSortSetChangedException extends RuntimeException {
    public GenderSortSetChangedException() {
        super("Esta lista ha cambiado.");
    }
}

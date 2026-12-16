package com.kuky.backend.games.exception;

/** The set was edited by the teacher after the round started (stale {@code version}; spec 095). */
public class OddOneOutSetChangedException extends RuntimeException {
    public OddOneOutSetChangedException() {
        super("Esta lista ha cambiado.");
    }
}

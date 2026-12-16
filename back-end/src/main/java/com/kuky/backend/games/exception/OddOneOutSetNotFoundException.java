package com.kuky.backend.games.exception;

/** No odd-one-out set with that id (spec 095). */
public class OddOneOutSetNotFoundException extends RuntimeException {
    public OddOneOutSetNotFoundException() {
        super("Esta lista ya no existe.");
    }
}

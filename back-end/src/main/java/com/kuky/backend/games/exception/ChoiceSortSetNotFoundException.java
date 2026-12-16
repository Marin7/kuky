package com.kuky.backend.games.exception;

/** No set of this kind with that id (specs 093, 094). */
public class ChoiceSortSetNotFoundException extends RuntimeException {
    public ChoiceSortSetNotFoundException() {
        super("Esta lista ya no existe.");
    }
}

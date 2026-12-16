package com.kuky.backend.games.exception;

/** No "¿El o la?" word set with that id (spec 093). */
public class GenderSortSetNotFoundException extends RuntimeException {
    public GenderSortSetNotFoundException() {
        super("Esta lista ya no existe.");
    }
}

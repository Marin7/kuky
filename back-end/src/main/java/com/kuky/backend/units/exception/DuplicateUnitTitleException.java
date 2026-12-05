package com.kuky.backend.units.exception;

public class DuplicateUnitTitleException extends RuntimeException {
    public DuplicateUnitTitleException() {
        super("Ya existe una unidad con ese título en este curso.");
    }
}

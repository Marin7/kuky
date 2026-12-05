package com.kuky.backend.units.exception;

public class UnitNotFoundException extends RuntimeException {
    public UnitNotFoundException() {
        super("Unidad no encontrada.");
    }
}

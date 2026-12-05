package com.kuky.backend.units.exception;

public class UnitHasLessonsException extends RuntimeException {
    public UnitHasLessonsException() {
        super("No se puede eliminar la unidad: mueve o elimina primero sus lecciones.");
    }
}

package com.kuky.backend.lessons.exception;

public class PageBlockNotFoundException extends RuntimeException {
    public PageBlockNotFoundException() {
        super("Bloque no encontrado.");
    }
}

package com.kuky.backend.lessons.exception;

public class LessonPageNotFoundException extends RuntimeException {
    public LessonPageNotFoundException() {
        super("Página no encontrada.");
    }
}

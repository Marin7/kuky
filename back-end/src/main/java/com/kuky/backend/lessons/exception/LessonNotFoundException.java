package com.kuky.backend.lessons.exception;

public class LessonNotFoundException extends RuntimeException {
    public LessonNotFoundException() {
        super("Lección no encontrada.");
    }
}

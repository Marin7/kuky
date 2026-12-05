package com.kuky.backend.lessons.exception;

public class LessonImageNotFoundException extends RuntimeException {
    public LessonImageNotFoundException() {
        super("Imagen no encontrada.");
    }
}

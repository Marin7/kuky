package com.kuky.backend.lessons.exception;

public class ActivityFullException extends RuntimeException {
    public ActivityFullException() {
        super("Una actividad no puede tener más de 4 respuestas.");
    }

    public ActivityFullException(String message) {
        super(message);
    }
}

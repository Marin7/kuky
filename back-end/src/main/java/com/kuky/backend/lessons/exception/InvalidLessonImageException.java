package com.kuky.backend.lessons.exception;

public class InvalidLessonImageException extends RuntimeException {
    public InvalidLessonImageException(String message) {
        super(message);
    }
}

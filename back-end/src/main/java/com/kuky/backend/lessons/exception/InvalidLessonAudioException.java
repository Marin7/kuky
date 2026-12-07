package com.kuky.backend.lessons.exception;

public class InvalidLessonAudioException extends RuntimeException {
    public InvalidLessonAudioException(String message) {
        super(message);
    }
}

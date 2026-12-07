package com.kuky.backend.lessons.exception;

public class LessonAudioNotFoundException extends RuntimeException {
    public LessonAudioNotFoundException() {
        super("El audio no existe.");
    }
}

package com.kuky.backend.lessons.exception;

/** A clip name that is empty (after removing control characters and trimming) or over 100 characters. */
public class InvalidLessonAudioNameException extends RuntimeException {
    public InvalidLessonAudioNameException() {
        super("El nombre del audio debe tener entre 1 y 100 caracteres.");
    }
}

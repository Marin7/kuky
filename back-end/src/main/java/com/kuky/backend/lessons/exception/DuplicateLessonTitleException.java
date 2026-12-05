package com.kuky.backend.lessons.exception;

public class DuplicateLessonTitleException extends RuntimeException {
    public DuplicateLessonTitleException() {
        super("Ya existe una lección con ese título en esta unidad.");
    }
}

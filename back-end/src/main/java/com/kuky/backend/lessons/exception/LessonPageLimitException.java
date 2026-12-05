package com.kuky.backend.lessons.exception;

public class LessonPageLimitException extends RuntimeException {
    public LessonPageLimitException() {
        super("Una lección no puede tener más de 50 páginas.");
    }
}

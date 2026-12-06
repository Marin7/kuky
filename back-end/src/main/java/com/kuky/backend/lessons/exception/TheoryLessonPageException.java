package com.kuky.backend.lessons.exception;

public class TheoryLessonPageException extends RuntimeException {
    public TheoryLessonPageException() {
        super("Una lección de teoría tiene una sola página: no se puede añadir ni eliminar.");
    }
}

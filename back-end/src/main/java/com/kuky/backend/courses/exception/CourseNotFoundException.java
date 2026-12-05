package com.kuky.backend.courses.exception;

public class CourseNotFoundException extends RuntimeException {
    public CourseNotFoundException() {
        super("Curso no encontrado.");
    }
}

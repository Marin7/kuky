package com.kuky.backend.lessons.exception;

public class GroupFullException extends RuntimeException {
    public GroupFullException() {
        super("Un grupo no puede tener más de 10 elementos.");
    }
}

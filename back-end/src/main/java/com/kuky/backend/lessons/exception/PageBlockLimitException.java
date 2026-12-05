package com.kuky.backend.lessons.exception;

public class PageBlockLimitException extends RuntimeException {
    public PageBlockLimitException() {
        super("Una página no puede tener más de 100 bloques.");
    }
}

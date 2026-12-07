package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

/** Base for exam-zone errors; mapped once in {@code GlobalExceptionHandler} to {@code {error, message}}. */
public abstract class ExamException extends RuntimeException {

    private final HttpStatus status;
    private final String code;

    protected ExamException(HttpStatus status, String code, String message) {
        super(message);
        this.status = status;
        this.code = code;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getCode() {
        return code;
    }
}

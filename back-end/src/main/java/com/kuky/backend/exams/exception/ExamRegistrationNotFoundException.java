package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

public class ExamRegistrationNotFoundException extends ExamException {

    public ExamRegistrationNotFoundException() {
        super(HttpStatus.NOT_FOUND, "EXAM_REGISTRATION_NOT_FOUND", "Esta inscripción ya no está activa.");
    }
}

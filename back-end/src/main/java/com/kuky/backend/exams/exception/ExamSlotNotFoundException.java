package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

public class ExamSlotNotFoundException extends ExamException {

    public ExamSlotNotFoundException() {
        super(HttpStatus.NOT_FOUND, "EXAM_SLOT_NOT_FOUND", "El examen no existe.");
    }
}

package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

public class ExamSlotClosedException extends ExamException {

    public ExamSlotClosedException() {
        super(HttpStatus.CONFLICT, "EXAM_SLOT_CLOSED", "Este examen ya ha comenzado; no se pueden hacer cambios.");
    }
}

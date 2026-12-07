package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

public class ExamSlotFullException extends ExamException {

    public ExamSlotFullException() {
        super(HttpStatus.CONFLICT, "EXAM_SLOT_FULL", "No quedan plazas libres en este examen. Elige otra fecha.");
    }
}

package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

public class ExamCapacityBelowRegistrationsException extends ExamException {

    public ExamCapacityBelowRegistrationsException(int seatsTaken) {
        super(HttpStatus.CONFLICT, "EXAM_CAPACITY_BELOW_REGISTRATIONS",
                "Ya hay " + seatsTaken + " alumnos inscritos; la capacidad no puede ser menor.");
    }
}

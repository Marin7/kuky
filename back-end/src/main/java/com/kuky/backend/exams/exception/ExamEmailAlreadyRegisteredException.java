package com.kuky.backend.exams.exception;

import org.springframework.http.HttpStatus;

public class ExamEmailAlreadyRegisteredException extends ExamException {

    public ExamEmailAlreadyRegisteredException() {
        super(HttpStatus.CONFLICT, "EXAM_EMAIL_ALREADY_REGISTERED", "Este correo ya está inscrito en un examen. Usa el enlace de tu correo de confirmación para cambiar o cancelar tu inscripción.");
    }
}

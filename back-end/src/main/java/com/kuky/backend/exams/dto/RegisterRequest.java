package com.kuky.backend.exams.dto;

import com.kuky.backend.exams.model.ExamLevel;
import com.kuky.backend.exams.model.ExamType;
import com.kuky.backend.exams.model.StudyYear;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.UUID;

/** Public registration from the (Romanian) exam page; every field is required. */
public record RegisterRequest(
        @NotNull(message = "Alege un examen.") UUID slotId,
        @NotBlank(message = "Prenumele este obligatoriu.")
        @Size(max = 100, message = "Prenumele poate avea cel mult 100 de caractere.") String firstName,
        @NotBlank(message = "Numele este obligatoriu.")
        @Size(max = 100, message = "Numele poate avea cel mult 100 de caractere.") String lastName,
        @NotBlank(message = "Adresa de e-mail este obligatorie.")
        @Size(max = 254, message = "Adresa de e-mail este prea lungă.") String email,
        @NotBlank(message = "Facultatea este obligatorie.")
        @Size(max = 150, message = "Facultatea poate avea cel mult 150 de caractere.") String faculty,
        @NotBlank(message = "Specializarea este obligatorie.")
        @Size(max = 150, message = "Specializarea poate avea cel mult 150 de caractere.") String specialization,
        @NotNull(message = "Alege anul de studiu.") StudyYear studyYear,
        @NotNull(message = "Alege tipul examenului.") ExamType examType,
        @NotNull(message = "Alege nivelul examenului.") ExamLevel level) {
}

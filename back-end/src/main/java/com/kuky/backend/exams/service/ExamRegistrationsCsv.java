package com.kuky.backend.exams.service;

import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.RegistrationDetails;

import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * Registration list as an Excel-friendly CSV (FR-022, research R10): UTF-8 with BOM so
 * diacritics survive, {@code ;} separators (Spanish/Romanian Excel default), every field quoted,
 * and cells starting with a formula character prefixed with {@code '} — names come from
 * anonymous input, so they must not be able to inject spreadsheet formulas.
 */
public final class ExamRegistrationsCsv {

    private static final String BOM = "﻿";
    private static final DateTimeFormatter REGISTERED_AT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    private ExamRegistrationsCsv() {
    }

    public static byte[] build(List<ExamRegistration> registrations, ZoneId zone) {
        StringBuilder sb = new StringBuilder(BOM);
        row(sb, "Apellido", "Nombre", "Email", "Facultad", "Especialidad", "Año de estudio", "Tipo de examen",
                "Nivel", "Fecha de inscripción");
        for (ExamRegistration r : registrations) {
            RegistrationDetails d = r.details();
            row(sb, r.lastName(), r.firstName(), r.email(),
                    d == null ? "" : d.faculty(),
                    d == null ? "" : d.specialization(),
                    d == null ? "" : d.studyYear().label(),
                    d == null ? "" : d.examType().label(),
                    d == null ? "" : d.level().label(),
                    REGISTERED_AT.format(r.createdAt().atZone(zone)));
        }
        return sb.toString().getBytes(StandardCharsets.UTF_8);
    }

    private static void row(StringBuilder sb, String... cells) {
        for (int i = 0; i < cells.length; i++) {
            if (i > 0) {
                sb.append(';');
            }
            sb.append(cell(cells[i]));
        }
        sb.append("\r\n");
    }

    static String cell(String value) {
        String v = value == null ? "" : value;
        if (!v.isEmpty() && "=+-@\t\r".indexOf(v.charAt(0)) >= 0) {
            v = "'" + v;
        }
        return '"' + v.replace("\"", "\"\"") + '"';
    }
}

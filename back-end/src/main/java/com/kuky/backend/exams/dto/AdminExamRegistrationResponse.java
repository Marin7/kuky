package com.kuky.backend.exams.dto;

import com.kuky.backend.exams.model.ExamLevel;
import com.kuky.backend.exams.model.ExamType;
import com.kuky.backend.exams.model.RegistrationSource;
import com.kuky.backend.exams.model.StudyYear;

import java.time.Instant;
import java.util.UUID;

/**
 * Teacher's view of a registrant. Never includes the management token. The five details are
 * {@code null} only for registrations made before they existed (V33_2).
 */
public record AdminExamRegistrationResponse(UUID id, String firstName, String lastName, String email,
                                            String faculty, String specialization, StudyYear studyYear,
                                            ExamType examType, ExamLevel level,
                                            Instant registeredAt, RegistrationSource source) {
}

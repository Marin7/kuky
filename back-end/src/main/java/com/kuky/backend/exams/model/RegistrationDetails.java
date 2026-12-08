package com.kuky.backend.exams.model;

/**
 * What a student declares on the public page besides name and email. Required on every new
 * registration (public or added by the teacher); {@code null} only on registrations made
 * before these fields existed (V33_2).
 */
public record RegistrationDetails(String faculty, String specialization, StudyYear studyYear,
                                  ExamType examType, ExamLevel level) {
}

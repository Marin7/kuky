package com.kuky.backend.exams.model;

import java.time.Instant;
import java.util.UUID;

/**
 * One university student's seat in one exam slot. Not linked to any site account.
 * {@code manageToken} backs the student's personal link and must never be exposed in listings.
 */
public record ExamRegistration(UUID id, UUID slotId, String firstName, String lastName, String email,
                               String manageToken, RegistrationSource source, Instant createdAt) {
}

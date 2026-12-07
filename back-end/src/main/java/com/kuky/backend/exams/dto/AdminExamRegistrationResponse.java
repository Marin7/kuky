package com.kuky.backend.exams.dto;

import com.kuky.backend.exams.model.RegistrationSource;

import java.time.Instant;
import java.util.UUID;

/** Teacher's view of a registrant. Never includes the management token. */
public record AdminExamRegistrationResponse(UUID id, String firstName, String lastName, String email,
                                            Instant registeredAt, RegistrationSource source) {
}

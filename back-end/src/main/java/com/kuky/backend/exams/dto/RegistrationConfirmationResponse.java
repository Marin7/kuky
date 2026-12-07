package com.kuky.backend.exams.dto;

/** Deliberately carries no management token: the personal link is only ever sent by email. */
public record RegistrationConfirmationResponse(ExamSlotSummary slot, String firstName, String lastName) {
}

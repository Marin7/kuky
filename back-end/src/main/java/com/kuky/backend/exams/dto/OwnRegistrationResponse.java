package com.kuky.backend.exams.dto;

/** What the personal link shows: only the owner's own name and slot; {@code active=false} once it started. */
public record OwnRegistrationResponse(String firstName, String lastName, ExamSlotSummary slot, boolean active) {
}

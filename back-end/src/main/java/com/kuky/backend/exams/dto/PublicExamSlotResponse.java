package com.kuky.backend.exams.dto;

import java.time.Instant;
import java.util.UUID;

/** Public slot view: aggregate seat count only, never any registrant data (FR-004). */
public record PublicExamSlotResponse(UUID id, String date, String time, Instant startsAt,
                                     String classroom, int capacity, int seatsLeft) {
}

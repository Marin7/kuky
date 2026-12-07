package com.kuky.backend.exams.dto;

import java.time.Instant;
import java.util.UUID;

/** {@code purgeOn} (YYYY-MM-DD) is set only for past slots: the day the slot is auto-deleted. */
public record AdminExamSlotResponse(UUID id, String date, String time, Instant startsAt, String classroom,
                                    int capacity, int seatsTaken, boolean upcoming, String purgeOn) {
}

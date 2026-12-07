package com.kuky.backend.exams.model;

import java.time.Instant;
import java.util.UUID;

/** One university exam sitting. {@code startsAt} is the absolute instant (entered in Romanian local time). */
public record ExamSlot(UUID id, Instant startsAt, String classroom, int capacity, Instant createdAt, Instant updatedAt) {
}

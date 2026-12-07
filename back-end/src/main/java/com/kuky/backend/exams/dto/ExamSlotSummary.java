package com.kuky.backend.exams.dto;

import java.util.UUID;

/** Date/time are Romanian wall-clock strings ({@code YYYY-MM-DD}, {@code HH:mm}). */
public record ExamSlotSummary(UUID id, String date, String time, String classroom) {
}

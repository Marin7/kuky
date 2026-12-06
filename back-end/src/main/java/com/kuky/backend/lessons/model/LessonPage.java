package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.UUID;

/**
 * A page of a lesson. {@code displayOrder} is contiguous (0..n-1) within its lesson.
 * {@code title}/{@code description} are the teacher's draft; the {@code published*} fields are what
 * visitors see ({@code publishedAt == null}: never published, spec 079).
 */
public record LessonPage(UUID id, UUID lessonId, String title, String description,
                         int displayOrder, Instant createdAt, Instant updatedAt,
                         String publishedTitle, String publishedDescription, Instant publishedAt,
                         boolean hasUnpublishedChanges) {

    public LessonPageStatus status() {
        if (publishedAt == null) {
            return LessonPageStatus.DRAFT;
        }
        return hasUnpublishedChanges ? LessonPageStatus.CHANGED : LessonPageStatus.PUBLISHED;
    }

    public boolean isPublished() {
        return publishedAt != null;
    }
}

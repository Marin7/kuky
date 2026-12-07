package com.kuky.backend.lessons.model;

import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.UUID;

/**
 * A page of a lesson. {@code displayOrder} is contiguous (0..n-1) within its lesson.
 * {@code title}/{@code description} are the teacher's draft; the {@code published*} fields are what
 * visitors see ({@code publishedAt == null}: never published, spec 079).
 * {@code translations}/{@code publishedTranslations} are the optional Romanian/English versions of the
 * title and description, draft and published (spec 082; {@code null} = none).
 */
public record LessonPage(UUID id, UUID lessonId, String title, String description,
                         int displayOrder, Instant createdAt, Instant updatedAt,
                         String publishedTitle, String publishedDescription, Instant publishedAt,
                         boolean hasUnpublishedChanges,
                         JsonNode translations, JsonNode publishedTranslations) {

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

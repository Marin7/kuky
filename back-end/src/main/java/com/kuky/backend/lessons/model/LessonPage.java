package com.kuky.backend.lessons.model;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A page of a lesson. {@code displayOrder} is contiguous (0..n-1) within its lesson.
 * {@code title}/{@code description} are the teacher's draft; the {@code published*} fields are what
 * visitors see ({@code publishedAt == null}: never published, spec 079).
 * {@code vocabulary}/{@code publishedVocabulary} are the page's vocabulary list, draft and published
 * (spec 084; never null, empty when none). {@code presentation}/{@code publishedPresentation} are how
 * the page is shown, draft and published (spec 085: scrolling page or slide).
 */
public record LessonPage(UUID id, UUID lessonId, String title, String description,
                         int displayOrder, Instant createdAt, Instant updatedAt,
                         String publishedTitle, String publishedDescription, Instant publishedAt,
                         boolean hasUnpublishedChanges,
                         List<VocabularyWord> vocabulary, List<VocabularyWord> publishedVocabulary,
                         PagePresentation presentation, PagePresentation publishedPresentation) {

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

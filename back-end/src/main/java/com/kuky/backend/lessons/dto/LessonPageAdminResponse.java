package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.LessonKind;
import com.kuky.backend.lessons.model.LessonPageStatus;
import com.kuky.backend.lessons.model.PagePresentation;
import com.kuky.backend.lessons.model.VocabularyWord;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * A lesson page for the teacher: the DRAFT title/description, its position, and its publication
 * state (spec 079: {@code publishedAt} null while never published). {@code vocabulary} is the draft
 * vocabulary list (spec 084, {@code []} when none) and {@code presentation} the draft presentation
 * (spec 085).
 */
public record LessonPageAdminResponse(UUID id, UUID lessonId, LessonKind lessonKind, String title,
                                      String description, int position, Instant createdAt,
                                      Instant updatedAt, LessonPageStatus status, Instant publishedAt,
                                      List<VocabularyWord> vocabulary,
                                      PagePresentation presentation) {}

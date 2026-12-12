package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.PagePresentation;
import com.kuky.backend.lessons.model.VocabularyWord;

import java.util.List;
import java.util.UUID;

/**
 * Teacher-only "Vista previa" (spec 079): one page's DRAFT in the public page shape. Blocks carry the
 * full admin content (answer keys included), so the client checks activities locally.
 * {@code vocabulary} is the draft vocabulary list (spec 084), {@code presentation} the draft
 * presentation (spec 085).
 */
public record LessonPagePreviewResponse(UUID id, String title, String description, UUID lessonId,
                                        String lessonTitle, List<PageBlockResponse> blocks,
                                        List<VocabularyWord> vocabulary,
                                        PagePresentation presentation) {}

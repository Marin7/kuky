package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.VocabularyWord;

import java.util.List;
import java.util.UUID;

/**
 * Public view of a lesson page, with its content blocks in order ({@code []} when none) and its
 * PUBLISHED vocabulary list (spec 084, {@code []} when none — not secret).
 */
public record LessonPageResponse(UUID id, String title, String description,
                                 List<PageBlockResponse> blocks, List<VocabularyWord> vocabulary) {}

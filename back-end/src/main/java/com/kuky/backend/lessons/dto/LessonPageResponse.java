package com.kuky.backend.lessons.dto;

import java.util.List;
import java.util.UUID;

/** Public view of a lesson page, with its content blocks in order ({@code []} when none). */
public record LessonPageResponse(UUID id, String title, String description,
                                 List<PageBlockResponse> blocks) {}

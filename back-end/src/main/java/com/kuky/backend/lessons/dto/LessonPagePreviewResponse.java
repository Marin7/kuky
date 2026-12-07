package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;
import java.util.UUID;

/**
 * Teacher-only "Vista previa" (spec 079): one page's DRAFT in the public page shape. Blocks carry the
 * full admin content (answer keys included), so the client checks activities locally. {@code translations}
 * is the draft's title/description translations (spec 082), omitted when none.
 */
public record LessonPagePreviewResponse(UUID id, String title, String description, UUID lessonId,
                                        String lessonTitle, List<PageBlockResponse> blocks,
                                        @JsonInclude(JsonInclude.Include.NON_EMPTY) JsonNode translations) {}

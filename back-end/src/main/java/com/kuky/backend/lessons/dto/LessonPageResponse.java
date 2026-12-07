package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;
import java.util.UUID;

/**
 * Public view of a lesson page, with its content blocks in order ({@code []} when none).
 * {@code translations} (spec 082) is the published Romanian/English title/description, omitted when none.
 */
public record LessonPageResponse(UUID id, String title, String description,
                                 List<PageBlockResponse> blocks,
                                 @JsonInclude(JsonInclude.Include.NON_EMPTY) JsonNode translations) {}

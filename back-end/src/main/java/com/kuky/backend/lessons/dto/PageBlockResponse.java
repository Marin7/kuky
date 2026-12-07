package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;
import java.util.UUID;

/**
 * Public view of a content block; {@code content} is already normalized. {@code row} is the
 * 1-based row number: blocks with the same value sit side by side, left to right in array order.
 * Only top-level blocks are listed; a {@code GROUP} carries its {@code children} (in order; their
 * {@code row} is the 1-based row inside the group), every other block omits the field.
 * {@code activityId} is set only on a BUTTON that is an answer of a playable activity (spec 074).
 * {@code translations} (spec 082) are the public translations ({@code PageBlock.publicTranslations()}:
 * never an activity's explanation), or the full draft ones in the teacher's preview; omitted when none.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PageBlockResponse(UUID id, String type, JsonNode content, int row,
                                List<PageBlockResponse> children, UUID activityId,
                                String activityRole,
                                @JsonInclude(JsonInclude.Include.NON_EMPTY) JsonNode translations) {}

package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Teacher view of a content block; {@code position} and {@code row} are 1-based. Only top-level
 * blocks are listed; a {@code GROUP} carries its {@code children} (their {@code position} and {@code row} are inside
 * the group), every other block omits the field. {@code activityId} is set on a BUTTON linked as
 * an answer of an activity (spec 074).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PageBlockAdminResponse(UUID id, UUID lessonPageId, String type, JsonNode content,
                                     int position, int row, Instant createdAt, Instant updatedAt,
                                     List<PageBlockAdminResponse> children,
                                     UUID activityId, String activityRole) {}

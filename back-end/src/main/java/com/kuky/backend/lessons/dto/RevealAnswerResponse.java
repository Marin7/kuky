package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

/**
 * The solution of a fill-in, matching, sort, classify or find-the-errors activity, given on request; {@code explanation} only when
 * non-empty. {@code answer} is set for a fill-in activity, {@code pairs} (right item block id per left item,
 * in order) for a matching activity, {@code order} (item block ids in correct order) for a sort activity, {@code assignments} (correct category GROUP id per item, in the public item order) for a
 * classify activity, {@code errorIds} (the wrong blocks, page reading order) and {@code corrections} (error block id → correction, non-empty ones only) for a find-the-errors activity.
 * A chat (spec 098) sets {@code answer} and {@code next}, the messages that follow it.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RevealAnswerResponse(String answer, String explanation, List<String> pairs, List<String> order,
                                   List<String> assignments, List<String> errorIds,
                                   Map<String, String> corrections, List<JsonNode> next) {

    /** Everything but a conversation. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs, List<String> order,
                                List<String> assignments, List<String> errorIds,
                                Map<String, String> corrections) {
        this(answer, explanation, pairs, order, assignments, errorIds, corrections, null);
    }

    /** A fill-in activity's solution carries no pairs. */
    public RevealAnswerResponse(String answer, String explanation) {
        this(answer, explanation, null, null, null, null, null);
    }

    /** A matching activity's solution. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs) {
        this(answer, explanation, pairs, null, null, null, null);
    }

    /** A sort activity's solution. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs, List<String> order) {
        this(answer, explanation, pairs, order, null, null, null);
    }

    /** A classify activity's solution. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs, List<String> order,
                                List<String> assignments) {
        this(answer, explanation, pairs, order, assignments, null, null);
    }
}

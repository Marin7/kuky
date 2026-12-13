package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * The solution of a fill-in, matching, sort or classify activity, given on request; {@code explanation} only when
 * non-empty. {@code answer} is set for a fill-in activity, {@code pairs} (right item block id per left item,
 * in order) for a matching activity, {@code order} (item block ids in correct order) for a sort activity, {@code assignments} (correct category GROUP id per item, in the public item order) for a
 * classify activity.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RevealAnswerResponse(String answer, String explanation, List<String> pairs, List<String> order,
                                   List<String> assignments) {

    /** A fill-in activity's solution carries no pairs. */
    public RevealAnswerResponse(String answer, String explanation) {
        this(answer, explanation, null, null, null);
    }

    /** A matching activity's solution. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs) {
        this(answer, explanation, pairs, null, null);
    }

    /** A sort activity's solution. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs, List<String> order) {
        this(answer, explanation, pairs, order, null);
    }
}

package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;
import java.util.Map;

/**
 * The solution of a fill-in or matching activity, given on request; {@code explanation} only when non-empty.
 * {@code answer} is set for a fill-in activity, {@code pairs} (right item block id per left item, in order)
 * for a matching activity. {@code explanationTranslations} (spec 082) is set only together with
 * {@code explanation}.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RevealAnswerResponse(String answer, String explanation, List<String> pairs,
                                   Map<String, String> explanationTranslations) {

    /** A fill-in activity's solution carries no pairs. */
    public RevealAnswerResponse(String answer, String explanation) {
        this(answer, explanation, null, null);
    }

    /** No translated explanation. */
    public RevealAnswerResponse(String answer, String explanation, List<String> pairs) {
        this(answer, explanation, pairs, null);
    }
}

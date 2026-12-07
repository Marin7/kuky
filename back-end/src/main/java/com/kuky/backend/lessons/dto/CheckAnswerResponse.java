package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;
import java.util.Map;

/**
 * Result of checking a choice question. {@code explanation} is present only for a correct answer
 * with a non-empty explanation; a wrong answer reveals nothing but {@code correct: false}. {@code results}
 * (right/wrong per gap, in order) is set only for a MULTI_BLANK block. {@code explanationTranslations}
 * (spec 082: language → translated explanation) is set only together with {@code explanation}.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckAnswerResponse(boolean correct, String explanation, List<Boolean> results,
                                  Map<String, String> explanationTranslations) {

    /** Single-answer blocks carry no per-gap results. */
    public CheckAnswerResponse(boolean correct, String explanation) {
        this(correct, explanation, null, null);
    }

    /** No translated explanation. */
    public CheckAnswerResponse(boolean correct, String explanation, List<Boolean> results) {
        this(correct, explanation, results, null);
    }
}

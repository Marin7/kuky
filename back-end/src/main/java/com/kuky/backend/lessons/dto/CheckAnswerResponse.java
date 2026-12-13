package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/**
 * Result of checking a choice question. {@code explanation} is present only for a correct answer
 * with a non-empty explanation; a wrong answer reveals nothing but {@code correct: false}. {@code results}
 * (right/wrong per gap, in order) is set only for a MULTI_BLANK block (and per left item for a MATCHING block, per position for a SORT block, per item for a CLASSIFY block).
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckAnswerResponse(boolean correct, String explanation, List<Boolean> results) {

    /** Single-answer blocks carry no per-gap results. */
    public CheckAnswerResponse(boolean correct, String explanation) {
        this(correct, explanation, null);
    }
}

package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import com.fasterxml.jackson.databind.JsonNode;

import java.util.List;
import java.util.Map;

/**
 * Result of checking a choice question. {@code explanation} is present only for a correct answer
 * with a non-empty explanation; a wrong answer reveals nothing but {@code correct: false}. {@code results}
 * (right/wrong per gap, in order) is set only for a MULTI_BLANK block (and per left item for a MATCHING block, per position for a SORT block, per item for a CLASSIFY block, per target for an instant DRAG_DROP_LINKED block, per selected block for a FIND_ERRORS block).
 * {@code corrections} (error block id → correction, non-empty ones only) is set only for a correct FIND_ERRORS answer that has some.
 * {@code next} (the messages that follow, possibly none) is set only for a right reply in a CHAT or SCENE block.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckAnswerResponse(boolean correct, String explanation, List<Boolean> results,
                                  Map<String, String> corrections, List<JsonNode> next) {

    /** Everything but a conversation. */
    public CheckAnswerResponse(boolean correct, String explanation, List<Boolean> results,
                               Map<String, String> corrections) {
        this(correct, explanation, results, corrections, null);
    }

    /** Single-answer blocks carry no per-gap results. */
    public CheckAnswerResponse(boolean correct, String explanation) {
        this(correct, explanation, null, null);
    }

    /** Per-gap / per-item results, no corrections. */
    public CheckAnswerResponse(boolean correct, String explanation, List<Boolean> results) {
        this(correct, explanation, results, null);
    }
}

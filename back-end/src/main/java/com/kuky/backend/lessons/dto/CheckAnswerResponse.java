package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * Result of checking a choice question. {@code explanation} is present only for a correct answer
 * with a non-empty explanation; a wrong answer reveals nothing but {@code correct: false}.
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record CheckAnswerResponse(boolean correct, String explanation) {}

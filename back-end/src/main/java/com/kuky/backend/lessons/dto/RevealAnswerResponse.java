package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

/** The solution of a fill-in activity, given on request; {@code explanation} only when non-empty. */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record RevealAnswerResponse(String answer, String explanation) {}

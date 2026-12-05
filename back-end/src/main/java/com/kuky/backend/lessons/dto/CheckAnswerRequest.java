package com.kuky.backend.lessons.dto;

import java.util.UUID;

/** Deliberately no bean-validation: a bad answer must answer 422 (service), not 400. */
public record CheckAnswerRequest(UUID buttonId) {}

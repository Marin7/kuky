package com.kuky.backend.lessons.dto;

import java.util.List;
import java.util.UUID;

/**
 * {@code buttonId} answers an ACTIVITY, {@code answer} (typed text) a FILL_ANSWER block, {@code choice} (true/false) a TRUE_FALSE block, {@code placements} (item block id or null per target, in target order) a DRAG_DROP_LINKED block. Deliberately
 * no bean-validation: a bad answer must answer 422 (service), not 400.
 */
public record CheckAnswerRequest(UUID buttonId, String answer, Boolean choice,
                                List<String> placements) {}

package com.kuky.backend.lessons.dto;

import java.util.List;
import java.util.UUID;

/**
 * {@code answerId} (or its older alias {@code buttonId}, still accepted for pages opened before spec 088) answers an ACTIVITY with one of its linked answers, a button or an image; {@code answer} (typed text) a FILL_ANSWER block, {@code placements} (item block id or null per target, in target order) a DRAG_DROP_LINKED block, {@code answers} (typed text per gap, in order) a MULTI_BLANK block, {@code pairs} (right item block id or null per left item, in left order) a MATCHING block, {@code order} (item block id shown in each position, in position order) a SORT block, {@code assignments} (category GROUP id per item, in the public item order) a CLASSIFY block, {@code selected} (the item block ids the learner marked as wrong, as many as there are errors) a FIND_ERRORS block, {@code step} (the message being answered) with {@code option} (0-2) or {@code answer} a CHAT block (spec 098). Deliberately
 * no bean-validation: a bad answer must answer 422 (service), not 400.
 */
public record CheckAnswerRequest(UUID buttonId, UUID answerId, String answer,
                                List<String> placements, List<String> answers,
                                List<String> pairs, List<String> order,
                                List<String> assignments, List<String> selected,
                                Integer step, Integer option) {}

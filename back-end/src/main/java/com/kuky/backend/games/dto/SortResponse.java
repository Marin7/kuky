package com.kuky.backend.games.dto;

/** The judgement of one sort: whether it was right, the right choice, the teacher's note and
 * the conjugated form ("" for a noun). */
public record SortResponse(boolean correct, String choice, String note, String form) {
}

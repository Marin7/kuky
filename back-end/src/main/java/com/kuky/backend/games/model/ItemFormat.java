package com.kuky.backend.games.model;

/** How the items of a {@link SortKind} are written (spec 094). */
public enum ItemFormat {
    /** A noun of 1–30 characters: Spanish letters, spaces and hyphens; stored in lower case. */
    WORD,
    /** A sentence of up to 120 characters with exactly one gap "___"; capitals and punctuation kept. */
    GAP_SENTENCE
}

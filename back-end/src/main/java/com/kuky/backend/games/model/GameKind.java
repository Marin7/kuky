package com.kuky.backend.games.model;

/**
 * The games of the site (specs 091–095). A game's rules are code; only its instances (for
 * {@link #GUESS_WORD}: the words; for {@link #LETTER_WHEEL}: the wheels; for {@link #CHOICE_SORT}: the
 * sets, of several {@link SortKind}s, each shown to players as its own game; for {@link #ODD_ONE_OUT}: the
 * sets of groups) are data.
 */
public enum GameKind {
    GUESS_WORD("guess-word"),
    LETTER_WHEEL("letter-wheel"),
    CHOICE_SORT("choice-sort"),
    ODD_ONE_OUT("odd-one-out");

    private final String slug;

    GameKind(String slug) {
        this.slug = slug;
    }

    /** Path segment used by the API ({@code /api/v1/games/<slug>/**}). */
    public String slug() {
        return slug;
    }
}

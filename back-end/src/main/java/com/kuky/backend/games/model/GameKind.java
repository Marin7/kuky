package com.kuky.backend.games.model;

/**
 * The games of the site (specs 091, 092). A game's rules are code; only its instances (for
 * {@link #GUESS_WORD}: the words; for {@link #LETTER_WHEEL}: the wheels) are data. Today there are
 * two games.
 */
public enum GameKind {
    GUESS_WORD("guess-word"),
    LETTER_WHEEL("letter-wheel");

    private final String slug;

    GameKind(String slug) {
        this.slug = slug;
    }

    /** Path segment used by the API ({@code /api/v1/games/<slug>/**}). */
    public String slug() {
        return slug;
    }
}

package com.kuky.backend.games.model;

/**
 * The games of the site (spec 091). A game's rules are code; only its instances (for
 * {@link #GUESS_WORD}: the words) are data. Today there is one game.
 */
public enum GameKind {
    GUESS_WORD("guess-word");

    private final String slug;

    GameKind(String slug) {
        this.slug = slug;
    }

    /** Path segment used by the API ({@code /api/v1/games/guess-word/**}). */
    public String slug() {
        return slug;
    }
}

package com.kuky.backend.games.model;

import java.util.List;
import java.util.Optional;

/**
 * What a choice-sort set trains (spec 094). Each kind is shown to players as its own game.
 *
 * <p>Adding a kind (e.g. POR_PARA): a constant here, a migration widening
 * {@code choice_sort_sets_kind_check}, one entry in {@code SORT_KINDS} of
 * {@code front-end/src/lib/choiceSort.ts}, i18n strings, two thin route files and a catalog entry.
 */
public enum SortKind {
    GENDER("gender", List.of("EL", "LA"), ItemFormat.WORD),
    SER_ESTAR("ser-estar", List.of("SER", "ESTAR"), ItemFormat.GAP_SENTENCE);

    private final String slug;
    private final List<String> choices;
    private final ItemFormat format;

    SortKind(String slug, List<String> choices, ItemFormat format) {
        this.slug = slug;
        this.choices = choices;
        this.format = format;
    }

    /** Path segment used by the API. */
    public String slug() {
        return slug;
    }

    /** The two answers, in box order (left, right). */
    public List<String> choices() {
        return choices;
    }

    public ItemFormat format() {
        return format;
    }

    public boolean isChoice(String choice) {
        return choices.contains(choice);
    }

    public static Optional<SortKind> fromSlug(String slug) {
        for (SortKind k : values()) {
            if (k.slug.equals(slug)) return Optional.of(k);
        }
        return Optional.empty();
    }
}

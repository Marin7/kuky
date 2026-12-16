package com.kuky.backend.games.model;

import java.util.UUID;

/**
 * One noun of a "¿El o la?" word set (spec 093): the word (lower case), the article it takes, an
 * optional hint shown with the word ({@code ""} = none) and an optional note shown with the answer.
 */
public record GenderSortWord(UUID id, String word, Article article, String hint, String note) {
}

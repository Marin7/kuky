package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.Article;
import com.kuky.backend.games.model.GenderSortWord;

/** One word in the teacher's requests and responses; {@code id} is optional in requests. */
public record GenderSortWordDto(String id, String word, Article article, String hint, String note) {

    public static GenderSortWordDto of(GenderSortWord w) {
        return new GenderSortWordDto(w.id().toString(), w.word(), w.article(), w.hint(), w.note());
    }
}

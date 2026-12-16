package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.Article;

/** The judgement of one sort: whether it was right, the right article and the teacher's note. */
public record SortResponse(boolean correct, Article article, String note) {
}

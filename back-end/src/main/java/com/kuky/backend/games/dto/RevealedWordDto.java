package com.kuky.backend.games.dto;

import com.kuky.backend.games.model.Article;

import java.util.UUID;

public record RevealedWordDto(UUID id, Article article, String note) {
}

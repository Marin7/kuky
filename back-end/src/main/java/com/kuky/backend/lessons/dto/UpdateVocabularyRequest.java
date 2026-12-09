package com.kuky.backend.lessons.dto;

import com.kuky.backend.lessons.model.VocabularyWord;
import jakarta.validation.constraints.NotNull;

import java.util.List;

/** The page's complete draft vocabulary list, in order (spec 084); {@code []} empties it. */
public record UpdateVocabularyRequest(@NotNull List<VocabularyWord> words) {}

package com.kuky.backend.lessons.model;

/**
 * One vocabulary word of a lesson page (spec 084): a Spanish word or short expression and its optional
 * Romanian and English translations ({@code ""} = none; at least one is present once normalized).
 * Used as stored JSON, as request body element and as response element. In a request {@code id} is
 * optional and may be anything — {@code Vocabulary.normalize} keeps a valid unique UUID or assigns one.
 */
public record VocabularyWord(String id, String es, String ro, String en) {}

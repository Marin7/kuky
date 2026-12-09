package com.kuky.backend.lessons.service;

import com.kuky.backend.lessons.model.VocabularyWord;

import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/**
 * The rules of a page's vocabulary list (spec 084), as a pure helper: only {@link #normalize}'s result
 * is ever stored. Mirrored by {@code front-end/src/lib/vocabulary.ts} — keep the limits and the
 * cleaning/key rules identical.
 */
public final class Vocabulary {

    public static final int MAX_WORDS = 20;
    public static final int MAX_TEXT = 60;

    private Vocabulary() {}

    /** Trims, collapses inner whitespace runs to one space and drops control characters. */
    public static String clean(String text) {
        if (text == null) {
            return "";
        }
        String noControls = text.replaceAll("\\p{Cntrl}", " ");
        return noControls.trim().replaceAll("\\s+", " ");
    }

    /** The comparison key for duplicate Spanish words: cleaned and lower-cased; accents count. */
    public static String key(String es) {
        return clean(es).toLowerCase(Locale.ROOT);
    }

    /**
     * Validates and canonicalizes a submitted list, keeping its order.
     *
     * @throws IllegalArgumentException (→ 422) naming the first problem, in Spanish
     */
    public static List<VocabularyWord> normalize(List<VocabularyWord> words) {
        if (words == null) {
            return List.of();
        }
        if (words.size() > MAX_WORDS) {
            throw new IllegalArgumentException("Máximo " + MAX_WORDS + " palabras por página.");
        }
        List<VocabularyWord> result = new ArrayList<>(words.size());
        Set<String> keys = new HashSet<>();
        Set<String> ids = new HashSet<>();
        for (int i = 0; i < words.size(); i++) {
            VocabularyWord w = words.get(i);
            int n = i + 1;
            if (w == null) {
                throw new IllegalArgumentException("Palabra " + n + ": falta la palabra en español.");
            }
            String es = clean(w.es());
            String ro = clean(w.ro());
            String en = clean(w.en());
            if (es.isEmpty()) {
                throw new IllegalArgumentException("Palabra " + n + ": falta la palabra en español.");
            }
            if (es.length() > MAX_TEXT || ro.length() > MAX_TEXT || en.length() > MAX_TEXT) {
                throw new IllegalArgumentException("Palabra " + n + " («" + es + "»): cada texto admite como máximo "
                        + MAX_TEXT + " caracteres.");
            }
            if (ro.isEmpty() && en.isEmpty()) {
                throw new IllegalArgumentException("Palabra " + n + " («" + es
                        + "»): añade la traducción al rumano o al inglés.");
            }
            if (!keys.add(key(es))) {
                throw new IllegalArgumentException("«" + es + "» ya está en la lista.");
            }
            String id = validId(w.id());
            if (id == null || !ids.add(id)) {
                id = UUID.randomUUID().toString();
                ids.add(id);
            }
            result.add(new VocabularyWord(id, es, ro, en));
        }
        return List.copyOf(result);
    }

    private static String validId(String id) {
        if (id == null) {
            return null;
        }
        try {
            return UUID.fromString(id.trim()).toString();
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}

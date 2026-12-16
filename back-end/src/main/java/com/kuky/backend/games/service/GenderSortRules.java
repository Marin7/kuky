package com.kuky.backend.games.service;

import com.kuky.backend.games.model.Article;
import com.kuky.backend.games.model.GenderSortSet;
import com.kuky.backend.games.model.GenderSortWord;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

/**
 * The rules of "¿El o la?" (spec 093), pure: no Spring, no I/O. The teacher's word sets are
 * normalized and validated here, and each sort is judged here.
 *
 * <p>The limits and {@link #duplicateKey} are mirrored in {@code front-end/src/lib/genderSort.ts}
 * for the teacher's live checks — keep them identical.
 */
public final class GenderSortRules {

    public static final int MIN_WORDS = 10;
    public static final int MAX_WORDS = 60;
    public static final int TOPIC_MAX = 60;
    public static final int WORD_MAX = 30;
    public static final int HINT_MAX = 40;
    public static final int NOTE_MAX = 150;

    private GenderSortRules() {
    }

    /** One word row as sent by the teacher. */
    public record WordInput(String id, String word, Article article, String hint, String note) {
    }

    /** The outcome of one sort. The note is returned either way. */
    public record Judgement(boolean correct, Article article, String note) {
    }

    public static String normalizeTopic(String raw) {
        return GameText.normalizePlainText(raw, TOPIC_MAX, false, "El tema");
    }

    /**
     * Normalizes a set's words, keeping their order: words lower case, hints and notes as plain
     * text, ids kept when valid and unique, otherwise assigned.
     *
     * @throws IllegalArgumentException with a Spanish message (→ 422 VALIDATION_ERROR)
     */
    public static List<GenderSortWord> normalizeWords(List<WordInput> rows) {
        if (rows == null) {
            throw new IllegalArgumentException("Faltan las palabras.");
        }
        if (rows.size() < MIN_WORDS || rows.size() > MAX_WORDS) {
            throw new IllegalArgumentException("Una lista necesita entre " + MIN_WORDS + " y " + MAX_WORDS
                    + " palabras (tiene " + rows.size() + ").");
        }
        List<GenderSortWord> out = new ArrayList<>(rows.size());
        Set<UUID> ids = new HashSet<>();
        Map<String, Integer> seen = new HashMap<>();
        for (int i = 0; i < rows.size(); i++) {
            int n = i + 1;
            WordInput r = rows.get(i);
            if (r == null) {
                throw new IllegalArgumentException("Palabra " + n + ": falta la palabra.");
            }
            String word;
            String hint;
            String note;
            try {
                word = GameText.normalizeWordText(r.word(), 1, WORD_MAX, 1).toLowerCase(Locale.ROOT);
                hint = GameText.normalizePlainText(r.hint(), HINT_MAX, false, "La pista");
                note = GameText.normalizePlainText(r.note(), NOTE_MAX, false, "La nota");
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException("Palabra " + n + ": " + e.getMessage());
            }
            if (r.article() == null) {
                throw new IllegalArgumentException("Palabra " + n + ": elige el o la.");
            }
            Integer first = seen.putIfAbsent(duplicateKey(word, hint), n);
            if (first != null) {
                throw new IllegalArgumentException(
                        "Las palabras " + first + " y " + n + " están repetidas.");
            }
            UUID id = parse(r.id());
            if (id == null || !ids.add(id)) {
                id = UUID.randomUUID();
                ids.add(id);
            }
            out.add(new GenderSortWord(id, word, r.article(), hint, note));
        }
        return out;
    }

    /** Two words of a set may not share this key: accents and case ignored, Ñ ≠ N. */
    public static String duplicateKey(String word, String hint) {
        return GameText.fold(GameText.collapse(word == null ? "" : word).toUpperCase(Locale.ROOT)) + "|"
                + GameText.fold(GameText.collapse(hint == null ? "" : hint).toUpperCase(Locale.ROOT));
    }

    /**
     * Judges sorting the word {@code wordId} of {@code set} into {@code chosen}.
     *
     * @throws IllegalArgumentException for a missing/unknown word or article (→ 422)
     */
    public static Judgement judge(GenderSortSet set, String wordId, Article chosen) {
        UUID id = parse(wordId);
        if (id == null) {
            throw new IllegalArgumentException("Falta la palabra.");
        }
        GenderSortWord w = set.word(id)
                .orElseThrow(() -> new IllegalArgumentException("Esa palabra no es de esta lista."));
        if (chosen == null) {
            throw new IllegalArgumentException("Elige el o la.");
        }
        return new Judgement(w.article() == chosen, w.article(), w.note());
    }

    private static UUID parse(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}

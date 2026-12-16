package com.kuky.backend.games.service;

import java.util.LinkedHashSet;
import java.util.Locale;
import java.util.Set;

/**
 * Character rules shared by the word games (specs 091 and 092). Pure: no Spring, no I/O,
 * unit-tested in {@code GameTextTest}.
 *
 * <p>Accents are folded with an explicit map, never with Unicode decomposition, so that Ñ stays a
 * letter of its own (NFD would turn it into N + tilde). The front end mirrors {@link #fold} in
 * {@code front-end/src/lib/guessWord.ts} — keep them identical.
 */
public final class GameText {

    /** The 27 letters of the Spanish alphabet, in alphabetical order (Ñ after N). */
    public static final String ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    private static final String ACCENTED = "ÁÉÍÓÚÜ";

    private GameText() {
    }

    /** Upper-case letter of the word alphabet: A–Z, Ñ, or an accented vowel Á É Í Ó Ú Ü. */
    public static boolean isWordLetter(char upper) {
        return ALPHABET.indexOf(upper) >= 0 || ACCENTED.indexOf(upper) >= 0;
    }

    public static boolean isSeparator(char c) {
        return c == ' ' || c == '-';
    }

    /** Accented vowels to their base letter; everything else (Ñ included) unchanged. */
    public static char fold(char c) {
        return switch (c) {
            case 'Á' -> 'A';
            case 'É' -> 'E';
            case 'Í' -> 'I';
            case 'Ó' -> 'O';
            case 'Ú', 'Ü' -> 'U';
            default -> c;
        };
    }

    public static String fold(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (char c : s.toCharArray()) sb.append(fold(c));
        return sb.toString();
    }

    /** Trimmed, with every run of whitespace collapsed to one space. */
    public static String collapse(String raw) {
        return raw.strip().replaceAll("\\s+", " ");
    }

    /** Distinct characters (as typed) that may not appear in a word. */
    public static Set<Character> badChars(String s) {
        Set<Character> bad = new LinkedHashSet<>();
        for (char c : s.toCharArray()) {
            if (!isSeparator(c) && !isWordLetter(Character.toUpperCase(c))) bad.add(c);
        }
        return bad;
    }

    public static String describe(Set<Character> bad) {
        StringBuilder sb = new StringBuilder();
        for (char c : bad) {
            if (!sb.isEmpty()) sb.append(' ');
            sb.append(c);
        }
        return sb.toString();
    }

    /** Number of letters (spaces and hyphens not counted). */
    public static int letterCount(String word) {
        int n = 0;
        for (char c : word.toCharArray()) if (!isSeparator(c)) n++;
        return n;
    }

    /**
     * Normalizes a word for storage: trimmed, inner whitespace collapsed, upper-case. Allowed:
     * Spanish letters (any case), spaces and hyphens; {@code min}–{@code max} characters with at
     * least {@code minLetters} letters; no hyphen at either end and no two separators in a row.
     *
     * @throws IllegalArgumentException with a Spanish message (→ 422 VALIDATION_ERROR)
     */
    public static String normalizeWordText(String raw, int min, int max, int minLetters) {
        if (raw == null) throw new IllegalArgumentException("Escribe la palabra.");
        String s = collapse(raw);
        Set<Character> bad = badChars(s);
        if (!bad.isEmpty()) {
            throw new IllegalArgumentException("No se permiten estos caracteres: " + describe(bad));
        }
        if (s.length() < min || s.length() > max) {
            throw new IllegalArgumentException(
                    "La palabra debe tener entre " + min + " y " + max + " caracteres.");
        }
        if (letterCount(s) < minLetters) {
            throw new IllegalArgumentException(minLetters == 1
                    ? "La palabra debe tener al menos una letra."
                    : "La palabra debe tener al menos " + minLetters + " letras.");
        }
        if (isSeparator(s.charAt(0)) || isSeparator(s.charAt(s.length() - 1))) {
            throw new IllegalArgumentException("La palabra no puede empezar ni terminar con un guion.");
        }
        for (int i = 1; i < s.length(); i++) {
            if (isSeparator(s.charAt(i)) && isSeparator(s.charAt(i - 1))) {
                throw new IllegalArgumentException("No puede haber dos espacios o guiones seguidos.");
            }
        }
        return s.toUpperCase(Locale.ROOT);
    }

    /**
     * Normalizes plain text (a clue, a description, a topic): control characters become spaces,
     * whitespace collapsed, trimmed. Null counts as empty.
     *
     * @param label the field as the start of a Spanish sentence, e.g. "La pista"
     * @throws IllegalArgumentException when required and empty, or longer than {@code max}
     */
    public static String normalizePlainText(String raw, int max, boolean required, String label) {
        String s = raw == null ? "" : collapse(raw.replaceAll("\\p{Cntrl}", " "));
        if (required && s.isEmpty()) {
            throw new IllegalArgumentException(label + " debe tener entre 1 y " + max + " caracteres.");
        }
        if (s.length() > max) {
            throw new IllegalArgumentException(label + " puede tener como máximo " + max + " caracteres.");
        }
        return s;
    }

    private static final String GAP = "___";

    /**
     * Normalizes a sentence with one gap (spec 094): control characters become spaces, whitespace
     * collapsed, a run of three or more underscores becomes "___"; exactly one gap, no other
     * underscore, a letter outside the gap, at most {@code max} characters. Capitals and
     * punctuation are kept.
     *
     * <p>Mirrored by {@code normalizeGapSentence} in {@code front-end/src/lib/choiceSort.ts} — keep
     * identical.
     *
     * @throws IllegalArgumentException with a Spanish message (→ 422 VALIDATION_ERROR)
     */
    public static String normalizeGapSentence(String raw, int max) {
        String s = raw == null ? "" : collapse(raw.replaceAll("\\p{Cntrl}", " "));
        s = s.replaceAll("_{3,}", GAP);
        int gaps = 0;
        for (int i = s.indexOf(GAP); i >= 0; i = s.indexOf(GAP, i + GAP.length())) gaps++;
        if (gaps == 0) throw new IllegalArgumentException("La frase debe tener un hueco (___).");
        if (gaps > 1) throw new IllegalArgumentException("La frase solo puede tener un hueco (___).");
        String rest = s.replace(GAP, " ");
        if (rest.indexOf('_') >= 0) {
            throw new IllegalArgumentException("Escribe el hueco con tres guiones bajos (___).");
        }
        if (rest.chars().noneMatch(Character::isLetter)) {
            throw new IllegalArgumentException("La frase debe tener al menos una letra.");
        }
        if (s.length() > max) {
            throw new IllegalArgumentException("La frase puede tener como máximo " + max + " caracteres.");
        }
        return s;
    }
}

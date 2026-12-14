package com.kuky.backend.games.service;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * The rules of "Adivina la palabra" (spec 091). Pure: no Spring, no I/O, unit-tested in
 * {@code GuessWordRulesTest}. The teacher only supplies the word and its description; everything
 * else — lives, alphabet, accent folding, how a round is played — is decided here.
 *
 * <p>The limits and {@link #normalizeWord} are mirrored by {@code front-end/src/lib/guessWord.ts}
 * for the teacher's form — keep them identical.
 *
 * <p>Rounds are never stored: {@link #play} replays the whole move history of a round on every
 * request, so the browser never needs (or gets) the word before the round has ended.
 */
public final class GuessWordRules {

    public static final int MAX_LIVES = 6;
    public static final int WORD_MIN = 2;
    public static final int WORD_MAX = 30;
    public static final int MIN_LETTERS = 2;
    public static final int DESCRIPTION_MAX = 300;
    public static final int ANSWER_MAX = 60;
    public static final int MAX_MOVES = 60;
    /** The 27 letters of the Spanish alphabet, as shown on the keyboard. */
    public static final String ALPHABET = "ABCDEFGHIJKLMNÑOPQRSTUVWXYZ";
    private static final String ACCENTED = "ÁÉÍÓÚÜ";

    private GuessWordRules() {
    }

    // ---- Types ------------------------------------------------------------------------------

    public enum TileKind { LETTER, SPACE, HYPHEN }

    /** One position of the word. {@code ch} is null for a letter that is still hidden. */
    public record Tile(TileKind kind, Character ch) {
    }

    /** One move of a round: exactly one of {@code letter} (one letter) or {@code word} (Resolver). */
    public record Move(String letter, String word) {
        public static Move letter(String l) {
            return new Move(l, null);
        }

        public static Move word(String w) {
            return new Move(null, w);
        }
    }

    public enum Status { PLAYING, WON, LOST }

    public record TriedLetter(char letter, boolean correct) {
    }

    /** What the last move did, so the page can announce it. */
    public record LastMove(String type, Character letter, Integer occurrences, Boolean correct) {
        static LastMove ignored() {
            return new LastMove("IGNORED", null, null, null);
        }
    }

    /**
     * The state of a round after replaying its moves. {@code word} and {@code found} are null
     * while {@link Status#PLAYING} — the word never leaves the server before the end.
     */
    public record RoundState(Status status, List<Tile> tiles, List<Boolean> found, String word,
                             List<TriedLetter> tried, List<String> wrongWords, int livesLeft,
                             LastMove lastMove) {
    }

    // ---- Characters -------------------------------------------------------------------------

    /** Upper-case letter of the word alphabet: A–Z, Ñ, or an accented vowel Á É Í Ó Ú Ü. */
    static boolean isWordLetter(char upper) {
        return ALPHABET.indexOf(upper) >= 0 || ACCENTED.indexOf(upper) >= 0;
    }

    private static boolean isSeparator(char c) {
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

    static String fold(String s) {
        StringBuilder sb = new StringBuilder(s.length());
        for (char c : s.toCharArray()) sb.append(fold(c));
        return sb.toString();
    }

    private static String collapse(String raw) {
        return raw.strip().replaceAll("\\s+", " ");
    }

    /** Distinct characters (as typed) that may not appear in a word or answer. */
    private static Set<Character> badChars(String s) {
        Set<Character> bad = new LinkedHashSet<>();
        for (char c : s.toCharArray()) {
            if (!isSeparator(c) && !isWordLetter(Character.toUpperCase(c))) bad.add(c);
        }
        return bad;
    }

    private static String describe(Set<Character> bad) {
        StringBuilder sb = new StringBuilder();
        for (char c : bad) {
            if (!sb.isEmpty()) sb.append(' ');
            sb.append(c);
        }
        return sb.toString();
    }

    public static int letterCount(String word) {
        int n = 0;
        for (char c : word.toCharArray()) if (!isSeparator(c)) n++;
        return n;
    }

    // ---- Teacher input ----------------------------------------------------------------------

    /**
     * Normalizes a word for storage: trimmed, inner whitespace collapsed, upper-case. Allowed:
     * Spanish letters (any case), spaces and hyphens; 2–30 characters with at least 2 letters; no
     * hyphen at either end and no two separators in a row.
     *
     * @throws IllegalArgumentException with a Spanish message (→ 422 VALIDATION_ERROR)
     */
    public static String normalizeWord(String raw) {
        if (raw == null) throw new IllegalArgumentException("Escribe la palabra.");
        String s = collapse(raw);
        Set<Character> bad = badChars(s);
        if (!bad.isEmpty()) {
            throw new IllegalArgumentException("No se permiten estos caracteres: " + describe(bad));
        }
        if (s.length() < WORD_MIN || s.length() > WORD_MAX) {
            throw new IllegalArgumentException(
                    "La palabra debe tener entre " + WORD_MIN + " y " + WORD_MAX + " caracteres.");
        }
        if (letterCount(s) < MIN_LETTERS) {
            throw new IllegalArgumentException("La palabra debe tener al menos " + MIN_LETTERS + " letras.");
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
     * Normalizes a description: control characters become spaces, whitespace collapsed, trimmed,
     * 1–300 characters.
     */
    public static String normalizeDescription(String raw) {
        if (raw == null) throw new IllegalArgumentException("Escribe la descripción.");
        String s = collapse(raw.replaceAll("\\p{Cntrl}", " "));
        if (s.isEmpty() || s.length() > DESCRIPTION_MAX) {
            throw new IllegalArgumentException(
                    "La descripción debe tener entre 1 y " + DESCRIPTION_MAX + " caracteres.");
        }
        return s;
    }

    // ---- Moves ------------------------------------------------------------------------------

    /** The guessed base letter (A–Z or Ñ) of a letter move; an accented vowel is folded. */
    static char parseLetter(String raw) {
        String s = raw.strip();
        if (s.length() != 1) throw new IllegalArgumentException("Cada jugada debe ser una sola letra.");
        char c = fold(Character.toUpperCase(s.charAt(0)));
        if (ALPHABET.indexOf(c) < 0) throw new IllegalArgumentException("Esa tecla no es una letra.");
        return c;
    }

    /** A Resolver answer, normalized (trimmed, collapsed, upper-case) but not folded. */
    static String normalizeAnswer(String raw) {
        String s = collapse(raw);
        if (s.isEmpty() || s.length() > ANSWER_MAX) {
            throw new IllegalArgumentException("Escribe la palabra (hasta " + ANSWER_MAX + " caracteres).");
        }
        if (!badChars(s).isEmpty()) {
            throw new IllegalArgumentException("Escribe solo letras, espacios o guiones.");
        }
        return s.toUpperCase(Locale.ROOT);
    }

    private static void validate(List<Move> moves) {
        if (moves.size() > MAX_MOVES) throw new IllegalArgumentException("Demasiadas jugadas.");
        for (Move m : moves) {
            if (m == null || (m.letter() == null) == (m.word() == null)) {
                throw new IllegalArgumentException("Cada jugada debe ser una letra o una palabra.");
            }
            if (m.letter() != null) parseLetter(m.letter());
            else normalizeAnswer(m.word());
        }
    }

    // ---- Playing ----------------------------------------------------------------------------

    /**
     * Replays a round of {@code word} (stored, normalized) with the given moves, in order. A letter
     * already tried, a repeated wrong answer and every move after the end are ignored at no cost.
     *
     * @throws IllegalArgumentException when any move is malformed (→ 422 VALIDATION_ERROR)
     */
    public static RoundState play(String word, List<Move> moves) {
        validate(moves);
        char[] chars = word.toCharArray();
        boolean[] revealed = new boolean[chars.length];
        String target = fold(word);
        int lives = MAX_LIVES;
        Map<Character, Boolean> tried = new LinkedHashMap<>();
        List<String> wrongWords = new ArrayList<>();
        Set<String> wrongKeys = new LinkedHashSet<>();
        Status status = Status.PLAYING;
        LastMove last = null;

        for (Move m : moves) {
            if (status != Status.PLAYING) break;
            if (m.letter() != null) {
                char l = parseLetter(m.letter());
                if (tried.containsKey(l)) {
                    last = LastMove.ignored();
                    continue;
                }
                int occurrences = 0;
                for (int i = 0; i < chars.length; i++) {
                    if (!isSeparator(chars[i]) && fold(chars[i]) == l) {
                        revealed[i] = true;
                        occurrences++;
                    }
                }
                tried.put(l, occurrences > 0);
                if (occurrences == 0) lives--;
                last = new LastMove("LETTER", l, occurrences, null);
                if (allRevealed(chars, revealed)) status = Status.WON;
                else if (lives == 0) status = Status.LOST;
            } else {
                String answer = normalizeAnswer(m.word());
                String key = fold(answer);
                if (key.equals(target)) {
                    status = Status.WON;
                    last = new LastMove("WORD", null, null, true);
                } else if (wrongKeys.contains(key)) {
                    last = LastMove.ignored();
                } else {
                    wrongKeys.add(key);
                    wrongWords.add(answer);
                    lives--;
                    last = new LastMove("WORD", null, null, false);
                    if (lives == 0) status = Status.LOST;
                }
            }
        }

        boolean ended = status != Status.PLAYING;
        List<Tile> tiles = new ArrayList<>(chars.length);
        List<Boolean> found = ended ? new ArrayList<>(chars.length) : null;
        for (int i = 0; i < chars.length; i++) {
            char c = chars[i];
            if (c == ' ') tiles.add(new Tile(TileKind.SPACE, null));
            else if (c == '-') tiles.add(new Tile(TileKind.HYPHEN, null));
            else tiles.add(new Tile(TileKind.LETTER, ended || revealed[i] ? c : null));
            if (found != null) found.add(isSeparator(c) || revealed[i]);
        }
        List<TriedLetter> triedList = new ArrayList<>();
        tried.forEach((l, ok) -> triedList.add(new TriedLetter(l, ok)));
        return new RoundState(status, tiles, found, ended ? word : null, triedList, wrongWords,
                lives, last);
    }

    /** The hidden layout at the start of a round. */
    public static List<Tile> startTiles(String word) {
        return play(word, List.of()).tiles();
    }

    private static boolean allRevealed(char[] chars, boolean[] revealed) {
        for (int i = 0; i < chars.length; i++) {
            if (!isSeparator(chars[i]) && !revealed[i]) return false;
        }
        return true;
    }
}

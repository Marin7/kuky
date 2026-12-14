package com.kuky.backend.games.service;

import com.kuky.backend.games.model.WheelLetter;
import com.kuky.backend.games.model.WheelLetter.Mode;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

/**
 * The rules of "La rueda de letras" (spec 092). Pure: no Spring, no I/O, unit-tested in
 * {@code LetterWheelRulesTest}. The teacher only supplies each wheel's letters (word, clue,
 * "Empieza por" / "Contiene"); everything else — how answers are matched, what a wrong answer
 * reveals, when a game is finished — is decided here.
 *
 * <p>The limits, {@link #matchKey} and {@link #wordFitsLetter} are mirrored by
 * {@code front-end/src/lib/letterWheel.ts} for the teacher's form — keep them identical.
 *
 * <p>Games are never stored: {@link #judge} judges the whole answer history of a game on every
 * request. Passing and the timer never reach the server — they change no judgement.
 */
public final class LetterWheelRules {

    public static final int MIN_LETTERS = 10;
    public static final int MAX_LETTERS = 27;
    public static final int TOPIC_MAX = 60;
    public static final int WORD_MAX = 30;
    public static final int CLUE_MAX = 200;
    public static final int ANSWER_MAX = 60;
    /** Other accepted answers per letter, besides the main word. */
    public static final int ALTERNATIVES_MAX = 4;
    /** A one-letter typo is only forgiven on accepted words with at least this many letters. */
    public static final int TYPO_MIN_LETTERS = 5;
    /** Singular/plural is only forgiven when both forms have at least this many characters. */
    public static final int PLURAL_MIN_LENGTH = 3;

    private LetterWheelRules() {
    }

    // ---- Types ------------------------------------------------------------------------------

    /** A letter row as the teacher sent it, before normalization. */
    public record LetterInput(String letter, Mode mode, String word, String clue, List<String> alternatives) {

        /** A row with no other accepted answers. */
        public LetterInput(String letter, Mode mode, String word, String clue) {
            this(letter, mode, word, clue, null);
        }
    }

    /** One answer of a game: the letter it was given for, and the text typed. */
    public record Answer(String letter, String answer) {
    }

    public enum State { PENDING, RIGHT, WRONG }

    /** Why a not-exactly-right answer still counts as right ("¡Casi!"). */
    public enum Close { TYPO, PLURAL }

    /**
     * How a typed answer compares with a letter's accepted words: wrong, exactly right
     * ({@code close} null), or right but only close to {@code closeTo} (one of the accepted words).
     */
    public record Match(boolean right, Close close, String closeTo) {

        static final Match WRONG = new Match(false, null, null);
        static final Match EXACT = new Match(true, null, null);
    }

    /**
     * One letter after judging. {@code word} is null unless the letter is {@link State#WRONG} or
     * the game is finished; {@code given} is null unless the game is finished and the letter was
     * answered; {@code alternatives} (the other accepted answers) is empty unless the game is
     * finished. {@code close}/{@code closeTo} are set on a RIGHT letter whose answer was only close
     * (a typo or singular/plural) — at once, since the letter is done; null otherwise.
     */
    public record LetterResult(char letter, State state, String word, String given, List<String> alternatives,
                               Close close, String closeTo) {

        public LetterResult {
            alternatives = alternatives == null ? List.of() : List.copyOf(alternatives);
        }

        public LetterResult(char letter, State state, String word, String given, List<String> alternatives) {
            this(letter, state, word, given, alternatives, null, null);
        }

        public LetterResult(char letter, State state, String word, String given) {
            this(letter, state, word, given, List.of(), null, null);
        }
    }

    public record Judgement(boolean finished, List<LetterResult> letters, int right, int wrong,
                            int pending) {
    }

    // ---- Matching ---------------------------------------------------------------------------

    /** Upper-case, whitespace collapsed, accents folded (Ñ kept). */
    public static String matchKey(String s) {
        return GameText.fold(GameText.collapse(s).toUpperCase(Locale.ROOT));
    }

    /** Whether {@code word} starts with / contains {@code letter} (accents ignored, Ñ ≠ N). */
    public static boolean wordFitsLetter(String word, char letter, Mode mode) {
        String key = matchKey(word);
        if (key.isEmpty()) return false;
        return mode == Mode.CONTAINS ? key.indexOf(letter) >= 0 : key.charAt(0) == letter;
    }

    /**
     * Whether a typed answer is the word. Any characters are accepted (they simply do not match);
     * the answer is cut to {@link #ANSWER_MAX} characters first.
     */
    public static boolean isRight(String answer, String word) {
        String a = answer.length() > ANSWER_MAX ? answer.substring(0, ANSWER_MAX) : answer;
        return matchKey(a).equals(matchKey(word));
    }

    /**
     * Judges a typed answer against the letter's accepted words (the word, then its other accepted
     * answers): exactly right on any of them first; else close to the first one it is close to —
     * singular/plural before a typo; else wrong.
     */
    public static Match match(String answer, WheelLetter letter) {
        List<String> accepted = new ArrayList<>(1 + letter.alternatives().size());
        accepted.add(letter.word());
        accepted.addAll(letter.alternatives());
        String a = matchKey(answer.length() > ANSWER_MAX ? answer.substring(0, ANSWER_MAX) : answer);
        if (a.isEmpty()) return Match.WRONG;
        for (String w : accepted) {
            if (a.equals(matchKey(w))) return Match.EXACT;
        }
        for (Close kind : List.of(Close.PLURAL, Close.TYPO)) {
            for (String w : accepted) {
                String k = matchKey(w);
                boolean close = kind == Close.PLURAL ? isPluralPair(a, k)
                        : GameText.letterCount(k) >= TYPO_MIN_LETTERS && isOneTypo(a, k);
                if (close) return new Match(true, kind, w);
            }
        }
        return Match.WRONG;
    }

    /**
     * The regular Spanish plural of a match key: +S after a vowel, Z → CES, +ES after any other
     * letter. Irregular or invariable plurals (el lunes / los lunes) are left to the teacher's
     * other accepted answers.
     */
    static String plural(String key) {
        char last = key.charAt(key.length() - 1);
        if ("AEIOU".indexOf(last) >= 0) return key + "S";
        if (last == 'Z') return key.substring(0, key.length() - 1) + "CES";
        return key + "ES";
    }

    /** Whether one key is the regular plural of the other (both at least {@link #PLURAL_MIN_LENGTH} long). */
    static boolean isPluralPair(String a, String b) {
        if (Math.min(a.length(), b.length()) < PLURAL_MIN_LENGTH) return false;
        return plural(a).equals(b) || plural(b).equals(a);
    }

    /**
     * Whether two different keys are one typo apart: one character changed, added or removed, or
     * two neighbouring characters swapped. Changing N into Ñ (or back) is never a typo — they are
     * different letters, as everywhere in the game.
     */
    static boolean isOneTypo(String a, String b) {
        if (a.equals(b)) return false;
        int la = a.length();
        int lb = b.length();
        if (Math.abs(la - lb) > 1) return false;
        if (la != lb) {
            String shorter = la < lb ? a : b;
            String longer = la < lb ? b : a;
            int i = 0;
            while (i < shorter.length() && shorter.charAt(i) == longer.charAt(i)) i++;
            return shorter.substring(i).equals(longer.substring(i + 1));
        }
        int i = 0;
        while (a.charAt(i) == b.charAt(i)) i++;
        if (a.substring(i + 1).equals(b.substring(i + 1))) {
            char x = a.charAt(i);
            char y = b.charAt(i);
            return !((x == 'N' && y == 'Ñ') || (x == 'Ñ' && y == 'N'));
        }
        return i + 1 < la && a.charAt(i) == b.charAt(i + 1) && a.charAt(i + 1) == b.charAt(i)
                && a.substring(i + 2).equals(b.substring(i + 2));
    }

    // ---- Teacher input ----------------------------------------------------------------------

    /** Topic: optional plain text, 0–60 characters; null gives {@code ""}. */
    public static String normalizeTopic(String raw) {
        return GameText.normalizePlainText(raw, TOPIC_MAX, false, "El tema");
    }

    /**
     * Validates and normalizes a wheel's letters, returned in alphabetical order (Ñ after N).
     *
     * @throws IllegalArgumentException with a Spanish message; per-letter messages start with
     *                                  "Letra X: " (→ 422 VALIDATION_ERROR)
     */
    public static List<WheelLetter> normalizeLetters(List<LetterInput> input) {
        if (input == null) throw new IllegalArgumentException("Faltan las letras de la rueda.");
        List<WheelLetter> out = new ArrayList<>(input.size());
        Set<Character> seen = new HashSet<>();
        for (LetterInput in : input) {
            if (in == null || in.letter() == null || in.letter().strip().length() != 1) {
                throw new IllegalArgumentException("Cada fila debe indicar una sola letra.");
            }
            char letter = in.letter().strip().toUpperCase(Locale.ROOT).charAt(0);
            if (GameText.ALPHABET.indexOf(letter) < 0) {
                throw new IllegalArgumentException("«" + in.letter().strip() + "» no es una letra de la rueda.");
            }
            if (!seen.add(letter)) {
                throw new IllegalArgumentException("La letra " + letter + " está repetida.");
            }
            String prefix = "Letra " + letter + ": ";
            Mode mode = in.mode() == null ? Mode.STARTS : in.mode();
            String word;
            String clue;
            try {
                word = GameText.normalizeWordText(in.word(), 1, WORD_MAX, 1);
                clue = GameText.normalizePlainText(in.clue(), CLUE_MAX, true, "La pista");
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException(prefix + e.getMessage());
            }
            if (!wordFitsLetter(word, letter, mode)) {
                throw new IllegalArgumentException(prefix + (mode == Mode.STARTS
                        ? "la palabra no empieza por " + letter + "."
                        : "la palabra no contiene la " + letter + "."));
            }
            List<String> alternatives = normalizeAlternatives(in.alternatives(), word, letter, mode, prefix);
            out.add(new WheelLetter(letter, mode, word, clue, alternatives));
        }
        if (out.size() < MIN_LETTERS) {
            throw new IllegalArgumentException(
                    "Una rueda necesita al menos " + MIN_LETTERS + " letras (tiene " + out.size() + ").");
        }
        if (out.size() > MAX_LETTERS) {
            throw new IllegalArgumentException("Una rueda puede tener como máximo " + MAX_LETTERS + " letras.");
        }
        out.sort(Comparator.comparingInt(l -> GameText.ALPHABET.indexOf(l.letter())));
        return out;
    }

    /**
     * The other accepted answers of a letter: blank entries skipped, each normalized like the word
     * and required to fit the letter the same way, duplicates (of the word or of each other, by
     * {@link #matchKey}) dropped keeping the first spelling, at most {@link #ALTERNATIVES_MAX}.
     */
    private static List<String> normalizeAlternatives(List<String> raw, String word, char letter, Mode mode,
                                                      String prefix) {
        if (raw == null) return List.of();
        List<String> out = new ArrayList<>();
        Set<String> keys = new HashSet<>();
        keys.add(matchKey(word));
        for (String r : raw) {
            if (r == null || r.isBlank()) continue;
            String alt;
            try {
                alt = GameText.normalizeWordText(r, 1, WORD_MAX, 1);
            } catch (IllegalArgumentException e) {
                String shown = r.strip().length() > 40 ? r.strip().substring(0, 40) + "…" : r.strip();
                throw new IllegalArgumentException(prefix + "otra respuesta «" + shown + "»: " + e.getMessage());
            }
            if (!wordFitsLetter(alt, letter, mode)) {
                throw new IllegalArgumentException(prefix + "«" + alt + "» " + (mode == Mode.STARTS
                        ? "no empieza por " + letter + "."
                        : "no contiene la " + letter + "."));
            }
            if (keys.add(matchKey(alt))) out.add(alt);
        }
        if (out.size() > ALTERNATIVES_MAX) {
            throw new IllegalArgumentException(
                    prefix + "como máximo " + ALTERNATIVES_MAX + " otras respuestas aceptadas.");
        }
        return out;
    }

    // ---- Playing ----------------------------------------------------------------------------

    /**
     * Judges a game of the wheel {@code letters} (stored, normalized) given its answer history.
     * The game is finished when {@code end} is true or no letter is pending.
     *
     * @throws IllegalArgumentException when the history is invalid: more answers than letters, a
     *                                  letter not in play or answered twice, or a blank answer
     *                                  (→ 422 VALIDATION_ERROR)
     */
    public static Judgement judge(List<WheelLetter> letters, List<Answer> answers, boolean end) {
        if (answers == null) throw new IllegalArgumentException("Faltan las respuestas.");
        if (answers.size() > letters.size()) throw new IllegalArgumentException("Demasiadas respuestas.");
        Set<Character> inPlay = new HashSet<>();
        for (WheelLetter l : letters) inPlay.add(l.letter());
        Map<Character, String> given = new HashMap<>();
        for (Answer a : answers) {
            if (a == null || a.letter() == null || a.letter().strip().length() != 1) {
                throw new IllegalArgumentException("Cada respuesta debe indicar una sola letra.");
            }
            char letter = a.letter().strip().toUpperCase(Locale.ROOT).charAt(0);
            if (!inPlay.contains(letter)) {
                throw new IllegalArgumentException("La letra " + letter + " no está en la rueda.");
            }
            if (a.answer() == null || a.answer().isBlank()) {
                throw new IllegalArgumentException("Escribe una respuesta.");
            }
            if (given.put(letter, a.answer().strip()) != null) {
                throw new IllegalArgumentException("La letra " + letter + " ya tiene respuesta.");
            }
        }

        int right = 0;
        int wrong = 0;
        List<State> states = new ArrayList<>(letters.size());
        List<Match> matches = new ArrayList<>(letters.size());
        for (WheelLetter l : letters) {
            String g = given.get(l.letter());
            Match m = g == null ? null : match(g, l);
            State s = m == null ? State.PENDING : m.right() ? State.RIGHT : State.WRONG;
            if (s == State.RIGHT) right++;
            if (s == State.WRONG) wrong++;
            states.add(s);
            matches.add(m);
        }
        int pending = letters.size() - right - wrong;
        boolean finished = end || pending == 0;

        List<LetterResult> results = new ArrayList<>(letters.size());
        for (int i = 0; i < letters.size(); i++) {
            WheelLetter l = letters.get(i);
            State s = states.get(i);
            String word = finished || s == State.WRONG ? l.word() : null;
            String g = finished ? given.get(l.letter()) : null;
            List<String> alts = finished ? l.alternatives() : List.of();
            Match m = matches.get(i);
            Close close = m == null ? null : m.close();
            results.add(new LetterResult(l.letter(), s, word, g, alts, close, close == null ? null : m.closeTo()));
        }
        return new Judgement(finished, results, right, wrong, pending);
    }
}

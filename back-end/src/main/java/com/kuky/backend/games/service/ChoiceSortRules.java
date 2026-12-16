package com.kuky.backend.games.service;

import com.kuky.backend.games.model.ChoiceSortItem;
import com.kuky.backend.games.model.ChoiceSortSet;
import com.kuky.backend.games.model.ItemFormat;
import com.kuky.backend.games.model.SortKind;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * The rules of the two-box sorting game ("¿El o la?", "¿Ser o estar?"; specs 093, 094), pure: no
 * Spring, no I/O. The teacher's sets are normalized and validated here, and each sort is judged
 * here.
 *
 * <p>The limits, the format checks and {@link #duplicateKey} are mirrored in
 * {@code front-end/src/lib/choiceSort.ts} for the teacher's live checks — keep them identical.
 */
public final class ChoiceSortRules {

    public static final int MIN_ITEMS = 10;
    public static final int MAX_ITEMS = 60;
    public static final int TOPIC_MAX = 60;
    public static final int WORD_MAX = 30;
    public static final int SENTENCE_MAX = 120;
    public static final int HINT_MAX = 40;
    public static final int NOTE_MAX = 150;
    public static final int FORM_MAX = 30;

    private ChoiceSortRules() {
    }

    /** One item row as sent by the teacher. */
    public record ItemInput(String id, String text, String choice, String hint, String note,
                            String serForm, String estarForm) {
    }

    /** The outcome of one sort. The note and the form are returned either way. */
    public record Judgement(boolean correct, String choice, String note, String form) {
    }

    public static String normalizeTopic(String raw) {
        return GameText.normalizePlainText(raw, TOPIC_MAX, false, "El tema");
    }

    /**
     * Normalizes a set's items, keeping their order: texts by the kind's format, the choice upper
     * case, hints and notes as plain text, ids kept when valid and unique, otherwise assigned.
     *
     * @throws IllegalArgumentException with a Spanish message (→ 422 VALIDATION_ERROR)
     */
    public static List<ChoiceSortItem> normalizeItems(SortKind kind, List<ItemInput> rows) {
        boolean sentences = kind.format() == ItemFormat.GAP_SENTENCE;
        String one = sentences ? "Frase" : "Palabra";
        String many = sentences ? "frases" : "palabras";
        if (rows == null) {
            throw new IllegalArgumentException("Faltan las " + many + ".");
        }
        if (rows.size() < MIN_ITEMS || rows.size() > MAX_ITEMS) {
            throw new IllegalArgumentException("Una lista necesita entre " + MIN_ITEMS + " y " + MAX_ITEMS + " "
                    + many + " (tiene " + rows.size() + ").");
        }
        List<ChoiceSortItem> out = new ArrayList<>(rows.size());
        Set<UUID> ids = new HashSet<>();
        Map<String, Integer> seen = new HashMap<>();
        for (int i = 0; i < rows.size(); i++) {
            int n = i + 1;
            ItemInput r = rows.get(i);
            if (r == null) {
                throw new IllegalArgumentException(
                        one + " " + n + ": falta la " + one.toLowerCase(Locale.ROOT) + ".");
            }
            String text;
            String hint;
            String note;
            String serForm;
            String estarForm;
            try {
                text = normalizeText(kind.format(), r.text());
                hint = GameText.normalizePlainText(r.hint(), HINT_MAX, false, "La pista");
                note = GameText.normalizePlainText(r.note(), NOTE_MAX, false, "La nota");
                serForm = sentences ? normalizeForm(r.serForm(), "ser") : "";
                estarForm = sentences ? normalizeForm(r.estarForm(), "estar") : "";
            } catch (IllegalArgumentException e) {
                throw new IllegalArgumentException(one + " " + n + ": " + e.getMessage());
            }
            String choice = normalizeChoice(r.choice());
            if (!kind.isChoice(choice)) {
                throw new IllegalArgumentException(one + " " + n + ": elige " + choiceList(kind) + ".");
            }
            Integer first = seen.putIfAbsent(duplicateKey(text, hint), n);
            if (first != null) {
                throw new IllegalArgumentException(
                        "Las " + many + " " + first + " y " + n + " están repetidas.");
            }
            UUID id = parse(r.id());
            if (id == null || !ids.add(id)) {
                id = UUID.randomUUID();
                ids.add(id);
            }
            out.add(new ChoiceSortItem(id, text, choice, hint, note, serForm, estarForm));
        }
        return out;
    }

    /** Two items of a set may not share this key: accents and case ignored, Ñ ≠ N. */
    public static String duplicateKey(String text, String hint) {
        return GameText.fold(GameText.collapse(text == null ? "" : text).toUpperCase(Locale.ROOT)) + "|"
                + GameText.fold(GameText.collapse(hint == null ? "" : hint).toUpperCase(Locale.ROOT));
    }

    /**
     * Judges sorting the item {@code itemId} of {@code set} into {@code chosen}.
     *
     * @throws IllegalArgumentException for a missing/unknown item, or a choice of another kind (→ 422)
     */
    public static Judgement judge(ChoiceSortSet set, String itemId, String chosen) {
        boolean sentences = set.kind().format() == ItemFormat.GAP_SENTENCE;
        UUID id = parse(itemId);
        if (id == null) {
            throw new IllegalArgumentException(sentences ? "Falta la frase." : "Falta la palabra.");
        }
        ChoiceSortItem item = set.item(id).orElseThrow(() -> new IllegalArgumentException(
                sentences ? "Esa frase no es de esta lista." : "Esa palabra no es de esta lista."));
        String choice = normalizeChoice(chosen);
        if (!set.kind().isChoice(choice)) {
            throw new IllegalArgumentException("Elige " + choiceList(set.kind()) + ".");
        }
        return new Judgement(item.choice().equals(choice), item.choice(), item.note(), item.form());
    }

    private static String normalizeText(ItemFormat format, String raw) {
        return switch (format) {
            case WORD -> GameText.normalizeWordText(raw, 1, WORD_MAX, 1).toLowerCase(Locale.ROOT);
            case GAP_SENTENCE -> GameText.normalizeGapSentence(raw, SENTENCE_MAX);
        };
    }

    /** A conjugated verb of a sentence ("está", "Son", "ha sido"): letters and spaces, case kept. */
    private static String normalizeForm(String raw, String verb) {
        String form = GameText.normalizePlainText(raw, FORM_MAX, false, "El verbo");
        if (form.isEmpty()) {
            throw new IllegalArgumentException("Escribe la forma de «" + verb + "».");
        }
        if (!form.matches("\\p{L}+( \\p{L}+)*")) {
            throw new IllegalArgumentException("El verbo solo puede tener letras y espacios.");
        }
        return form;
    }

    private static String normalizeChoice(String raw) {
        return raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT);
    }

    /** e.g. "el o la", "ser o estar". */
    private static String choiceList(SortKind kind) {
        return kind.choices().stream().map(c -> c.toLowerCase(Locale.ROOT)).collect(Collectors.joining(" o "));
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

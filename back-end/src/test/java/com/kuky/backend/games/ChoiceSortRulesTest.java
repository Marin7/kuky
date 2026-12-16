package com.kuky.backend.games;

import com.kuky.backend.games.model.ChoiceSortItem;
import com.kuky.backend.games.model.ChoiceSortSet;
import com.kuky.backend.games.model.SortKind;
import com.kuky.backend.games.service.ChoiceSortRules;
import com.kuky.backend.games.service.ChoiceSortRules.ItemInput;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Specs 093, 094: the pure rules of the two-box sorting game. */
class ChoiceSortRulesTest {

    private static final String[] NOUNS = {
            "libro", "mesa", "casa", "perro", "gato", "silla", "coche", "calle", "puerta", "ventana",
            "plato", "taza", "cama", "vaso", "sol", "luna", "tren", "barco", "nube", "playa"};

    /** {@code n} distinct valid gender rows; the first ones can be replaced by the test. */
    private static List<ItemInput> rows(int n) {
        List<ItemInput> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            String word = i < NOUNS.length ? NOUNS[i] : "palabra" + letters(i);
            out.add(new ItemInput(null, word, i % 2 == 0 ? "EL" : "LA", "", "", "", ""));
        }
        return out;
    }

    /** {@code n} distinct valid ser/estar rows. */
    private static List<ItemInput> sentences(int n) {
        List<ItemInput> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            out.add(new ItemInput(null, "La " + NOUNS[i % NOUNS.length] + " " + letters(i) + " ___ aquí.",
                    i % 2 == 0 ? "SER" : "ESTAR", "", "", "es", "está"));
        }
        return out;
    }

    /** A letters-only suffix so generated items stay valid and distinct. */
    private static String letters(int i) {
        StringBuilder sb = new StringBuilder();
        do {
            sb.append((char) ('a' + i % 26));
            i /= 26;
        } while (i > 0);
        return sb.toString();
    }

    private static List<ItemInput> with(ItemInput first, ItemInput second) {
        List<ItemInput> r = rows(10);
        r.set(0, first);
        if (second != null) r.set(1, second);
        return r;
    }

    private static List<ItemInput> serWith(ItemInput first, ItemInput second) {
        List<ItemInput> r = sentences(10);
        r.set(0, first);
        if (second != null) r.set(1, second);
        return r;
    }

    private static List<ChoiceSortItem> gender(List<ItemInput> rows) {
        return ChoiceSortRules.normalizeItems(SortKind.GENDER, rows);
    }

    private static List<ChoiceSortItem> serEstar(List<ItemInput> rows) {
        return ChoiceSortRules.normalizeItems(SortKind.SER_ESTAR, rows);
    }

    // ---- gender (spec 093) -----------------------------------------------------------------

    @Test
    void wordIsTrimmedAndLowerCasedKeepingAccents() {
        assertThat(gender(with(new ItemInput(null, "  Águila ", "EL", "", "", "", ""), null)).get(0).text())
                .isEqualTo("águila");
    }

    @Test
    void multiWordNounsAreAllowed() {
        assertThat(gender(with(new ItemInput(null, "Fin   de semana", "EL", "", "", "", ""), null)).get(0).text())
                .isEqualTo("fin de semana");
    }

    @Test
    void invalidWordsAreRefusedNamingTheRow() {
        for (String bad : List.of("mapa2", "-mapa", "ma--pa", "a".repeat(31), "")) {
            assertThatThrownBy(() -> gender(with(new ItemInput(null, bad, "EL", "", "", "", ""), null)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageStartingWith("Palabra 1:");
        }
    }

    @Test
    void missingOrForeignChoiceIsRefused() {
        for (String bad : new String[]{null, "", "ESTAR", "LOS"}) {
            assertThatThrownBy(() -> gender(with(new ItemInput(null, "mapa", bad, "", "", "", ""), null)))
                    .hasMessage("Palabra 1: elige el o la.");
        }
    }

    @Test
    void hintAndNoteLimits() {
        assertThatThrownBy(() -> gender(with(new ItemInput(null, "mapa", "EL", "x".repeat(41), "", "", ""), null)))
                .hasMessageStartingWith("Palabra 1:");
        assertThatThrownBy(() -> gender(with(new ItemInput(null, "mapa", "EL", "", "x".repeat(151), "", ""), null)))
                .hasMessageStartingWith("Palabra 1:");
        ChoiceSortItem item = gender(with(new ItemInput(null, "mapa", "EL", null, null, "", ""), null)).get(0);
        assertThat(item.hint()).isEmpty();
        assertThat(item.note()).isEmpty();
    }

    @Test
    void itemCountMustBeTenToSixty() {
        assertThatThrownBy(() -> gender(rows(9)))
                .hasMessageContaining("entre 10 y 60 palabras").hasMessageContaining("tiene 9");
        assertThatThrownBy(() -> gender(rows(61))).hasMessageContaining("tiene 61");
        assertThat(gender(rows(10))).hasSize(10);
        assertThat(gender(rows(60))).hasSize(60);
        assertThatThrownBy(() -> gender(null)).isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void duplicates() {
        // Same noun, different hints: allowed.
        assertThat(gender(with(
                new ItemInput(null, "cometa", "LA", "juguete", "", "", ""),
                new ItemInput(null, "Cometa", "EL", "astronomía", "", "", "")))).hasSize(10);
        assertThatThrownBy(() -> gender(with(
                new ItemInput(null, "cometa", "LA", "", "", "", ""),
                new ItemInput(null, "COMETA", "EL", "", "", "", ""))))
                .hasMessage("Las palabras 1 y 2 están repetidas.");
        // Accents are folded, Ñ is not N.
        assertThatThrownBy(() -> gender(with(
                new ItemInput(null, "canción", "LA", "", "", "", ""),
                new ItemInput(null, "cancion", "LA", "", "", "", ""))))
                .hasMessageContaining("repetidas");
        assertThat(gender(with(
                new ItemInput(null, "año", "EL", "", "", "", ""),
                new ItemInput(null, "ano", "EL", "", "", "", "")))).hasSize(10);
    }

    @Test
    void idsAreKeptWhenValidAndUnique() {
        String id = UUID.randomUUID().toString();
        List<ChoiceSortItem> items = gender(with(
                new ItemInput(id, "mapa", "EL", "", "", "", ""),
                new ItemInput(id, "mano", "LA", "", "", "", "")));
        assertThat(items.get(0).id().toString()).isEqualTo(id);
        assertThat(items.get(1).id().toString()).isNotEqualTo(id);
        assertThat(gender(with(new ItemInput("abc", "mapa", "EL", "", "", "", ""), null)).get(0).id()).isNotNull();
        assertThat(items.stream().map(ChoiceSortItem::id).distinct()).hasSize(10);
    }

    @Test
    void judge() {
        List<ChoiceSortItem> items = gender(with(new ItemInput(null, "agua", "EL", "", "Es femenina.", "", ""), null));
        ChoiceSortSet set = set(SortKind.GENDER, items);
        String agua = items.get(0).id().toString();

        ChoiceSortRules.Judgement right = ChoiceSortRules.judge(set, agua, "EL");
        assertThat(right.correct()).isTrue();
        assertThat(right.choice()).isEqualTo("EL");
        assertThat(right.note()).isEqualTo("Es femenina.");

        ChoiceSortRules.Judgement wrong = ChoiceSortRules.judge(set, agua, "la");
        assertThat(wrong.correct()).isFalse();
        assertThat(wrong.choice()).isEqualTo("EL");
        assertThat(wrong.note()).isEqualTo("Es femenina.");

        assertThatThrownBy(() -> ChoiceSortRules.judge(set, UUID.randomUUID().toString(), "EL"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> ChoiceSortRules.judge(set, "nope", "EL"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> ChoiceSortRules.judge(set, agua, null))
                .hasMessage("Elige el o la.");
        assertThatThrownBy(() -> ChoiceSortRules.judge(set, agua, "SER"))
                .hasMessage("Elige el o la.");
    }

    @Test
    void topic() {
        assertThat(ChoiceSortRules.normalizeTopic(null)).isEmpty();
        assertThat(ChoiceSortRules.normalizeTopic("  Comida  ")).isEqualTo("Comida");
        assertThatThrownBy(() -> ChoiceSortRules.normalizeTopic("x".repeat(61)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // ---- ser / estar (spec 094) -------------------------------------------------------------

    @Test
    void sentencesKeepCapitalsAndPunctuation_andChoiceIsUpperCased() {
        ChoiceSortItem item = serEstar(serWith(
                new ItemInput(null, "  ¿Dónde  _____  los niños? ", "estar", "", "", "es", "está"), null)).get(0);
        assertThat(item.text()).isEqualTo("¿Dónde ___ los niños?");
        assertThat(item.choice()).isEqualTo("ESTAR");
    }

    @Test
    void sentenceErrorsNameTheFrase() {
        for (String bad : List.of("Sin hueco.", "___ y ___.", "Un __ hueco.", "___ .")) {
            assertThatThrownBy(() -> serEstar(serWith(new ItemInput(null, bad, "SER", "", "", "es", "está"), null)))
                    .hasMessageStartingWith("Frase 1:");
        }
        assertThatThrownBy(() -> serEstar(sentences(9))).hasMessageContaining("10 y 60 frases");
        for (String bad : new String[]{null, "EL", "SERA"}) {
            assertThatThrownBy(() -> serEstar(serWith(new ItemInput(null, "Yo ___ aquí.", bad, "", "", "es", "está"), null)))
                    .hasMessage("Frase 1: elige ser o estar.");
        }
    }

    @Test
    void sentenceDuplicates() {
        assertThatThrownBy(() -> serEstar(serWith(
                new ItemInput(null, "Madrid ___ grande.", "SER", "", "", "es", "está"),
                new ItemInput(null, "MADRID  ___ GRANDE.", "SER", "", "", "es", "está"))))
                .hasMessage("Las frases 1 y 2 están repetidas.");
        assertThat(serEstar(serWith(
                new ItemInput(null, "Juan ___ aburrido.", "SER", "carácter", "", "es", "está"),
                new ItemInput(null, "Juan ___ aburrido.", "ESTAR", "ahora", "", "es", "está")))).hasSize(10);
    }

    @Test
    void judgeSerEstar() {
        List<ChoiceSortItem> items = serEstar(serWith(
                new ItemInput(null, "Madrid ___ en España.", "ESTAR", "", "estar: ubicación", "es", "está"), null));
        ChoiceSortSet set = set(SortKind.SER_ESTAR, items);
        String first = items.get(0).id().toString();

        assertThat(ChoiceSortRules.judge(set, first, "ESTAR").correct()).isTrue();
        ChoiceSortRules.Judgement wrong = ChoiceSortRules.judge(set, first, "SER");
        assertThat(wrong.correct()).isFalse();
        assertThat(wrong.choice()).isEqualTo("ESTAR");
        assertThat(wrong.note()).isEqualTo("estar: ubicación");
        assertThat(wrong.form()).isEqualTo("está");

        assertThatThrownBy(() -> ChoiceSortRules.judge(set, first, "EL")).hasMessage("Elige ser o estar.");
        assertThatThrownBy(() -> ChoiceSortRules.judge(set, UUID.randomUUID().toString(), "SER"))
                .hasMessage("Esa frase no es de esta lista.");
    }

    @Test
    void aSentenceNeedsBothConjugatedForms() {
        for (String bad : new String[]{null, "", "  ", "está2", "___", "x".repeat(31)}) {
            assertThatThrownBy(() -> serEstar(serWith(new ItemInput(null, "Yo ___ aquí.", "ESTAR", "", "", "soy", bad), null)))
                    .hasMessageStartingWith("Frase 1:");
            assertThatThrownBy(() -> serEstar(serWith(new ItemInput(null, "Yo ___ aquí.", "ESTAR", "", "", bad, "estoy"), null)))
                    .hasMessageStartingWith("Frase 1:");
        }
        ChoiceSortItem hours = serEstar(serWith(
                new ItemInput(null, "___ las tres.", "SER", "", "", "  Son ", "Están"), null)).get(0);
        assertThat(hours.serForm()).isEqualTo("Son");
        assertThat(hours.form()).isEqualTo("Son");
        assertThat(serEstar(serWith(new ItemInput(null, "Él ___ allí.", "ESTAR", "", "", "ha sido", "ha   estado"), null))
                .get(0).form()).isEqualTo("ha estado");
        // A noun has no forms, whatever is sent.
        assertThat(gender(with(new ItemInput(null, "mapa", "EL", "", "", "es", "está"), null)).get(0).estarForm()).isEmpty();
    }

    private static ChoiceSortSet set(SortKind kind, List<ChoiceSortItem> items) {
        return new ChoiceSortSet(UUID.randomUUID(), kind, "", items, 0, Instant.EPOCH, Instant.EPOCH);
    }
}

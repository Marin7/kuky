package com.kuky.backend.games;

import com.kuky.backend.games.model.Article;
import com.kuky.backend.games.model.GenderSortSet;
import com.kuky.backend.games.model.GenderSortWord;
import com.kuky.backend.games.service.GenderSortRules;
import com.kuky.backend.games.service.GenderSortRules.WordInput;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spec 093: the pure rules of "¿El o la?". */
class GenderSortRulesTest {

    private static final String[] NOUNS = {
            "libro", "mesa", "casa", "perro", "gato", "silla", "coche", "calle", "puerta", "ventana",
            "plato", "taza", "cama", "vaso", "sol", "luna", "tren", "barco", "nube", "playa"};

    /** {@code n} distinct valid rows; the first ones can be replaced by the test. */
    private static List<WordInput> rows(int n) {
        List<WordInput> out = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            String word = i < NOUNS.length ? NOUNS[i] : "palabra" + letters(i);
            out.add(new WordInput(null, word, i % 2 == 0 ? Article.EL : Article.LA, "", ""));
        }
        return out;
    }

    /** A letters-only suffix so generated words stay valid and distinct. */
    private static String letters(int i) {
        StringBuilder sb = new StringBuilder();
        do {
            sb.append((char) ('a' + i % 26));
            i /= 26;
        } while (i > 0);
        return sb.toString();
    }

    private static List<WordInput> with(WordInput first, WordInput second) {
        List<WordInput> r = rows(10);
        r.set(0, first);
        if (second != null) r.set(1, second);
        return r;
    }

    @Test
    void wordIsTrimmedAndLowerCasedKeepingAccents() {
        List<GenderSortWord> w = GenderSortRules.normalizeWords(
                with(new WordInput(null, "  Águila ", Article.EL, "", ""), null));
        assertThat(w.get(0).word()).isEqualTo("águila");
    }

    @Test
    void multiWordNounsAreAllowed() {
        List<GenderSortWord> w = GenderSortRules.normalizeWords(
                with(new WordInput(null, "Fin   de semana", Article.EL, "", ""), null));
        assertThat(w.get(0).word()).isEqualTo("fin de semana");
    }

    @Test
    void invalidWordsAreRefusedNamingTheRow() {
        for (String bad : List.of("mapa2", "-mapa", "ma--pa", "a".repeat(31), "")) {
            assertThatThrownBy(() -> GenderSortRules.normalizeWords(
                    with(new WordInput(null, bad, Article.EL, "", ""), null)))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageStartingWith("Palabra 1:");
        }
    }

    @Test
    void missingArticleIsRefused() {
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(
                with(new WordInput(null, "mapa", null, "", ""), null)))
                .hasMessageStartingWith("Palabra 1:");
    }

    @Test
    void hintAndNoteLimits() {
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(
                with(new WordInput(null, "mapa", Article.EL, "x".repeat(41), ""), null)))
                .hasMessageStartingWith("Palabra 1:");
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(
                with(new WordInput(null, "mapa", Article.EL, "", "x".repeat(151)), null)))
                .hasMessageStartingWith("Palabra 1:");
        List<GenderSortWord> w = GenderSortRules.normalizeWords(
                with(new WordInput(null, "mapa", Article.EL, null, null), null));
        assertThat(w.get(0).hint()).isEmpty();
        assertThat(w.get(0).note()).isEmpty();
    }

    @Test
    void wordCountMustBeTenToSixty() {
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(rows(9)))
                .hasMessageContaining("entre 10 y 60").hasMessageContaining("tiene 9");
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(rows(61)))
                .hasMessageContaining("tiene 61");
        assertThat(GenderSortRules.normalizeWords(rows(10))).hasSize(10);
        assertThat(GenderSortRules.normalizeWords(rows(60))).hasSize(60);
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void duplicates() {
        // Same noun, different hints: allowed.
        assertThat(GenderSortRules.normalizeWords(with(
                new WordInput(null, "cometa", Article.LA, "juguete", ""),
                new WordInput(null, "Cometa", Article.EL, "astronomía", "")))).hasSize(10);
        // Same noun, same (empty) hint: refused naming both rows.
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(with(
                new WordInput(null, "cometa", Article.LA, "", ""),
                new WordInput(null, "COMETA", Article.EL, "", ""))))
                .hasMessage("Las palabras 1 y 2 están repetidas.");
        // Accents are folded.
        assertThatThrownBy(() -> GenderSortRules.normalizeWords(with(
                new WordInput(null, "canción", Article.LA, "", ""),
                new WordInput(null, "cancion", Article.LA, "", ""))))
                .hasMessageContaining("repetidas");
        // Ñ is not N.
        assertThat(GenderSortRules.normalizeWords(with(
                new WordInput(null, "año", Article.EL, "", ""),
                new WordInput(null, "ano", Article.EL, "", "")))).hasSize(10);
    }

    @Test
    void idsAreKeptWhenValidAndUnique() {
        String id = UUID.randomUUID().toString();
        List<GenderSortWord> w = GenderSortRules.normalizeWords(with(
                new WordInput(id, "mapa", Article.EL, "", ""),
                new WordInput(id, "mano", Article.LA, "", "")));
        assertThat(w.get(0).id().toString()).isEqualTo(id);
        assertThat(w.get(1).id().toString()).isNotEqualTo(id);
        List<GenderSortWord> bad = GenderSortRules.normalizeWords(
                with(new WordInput("abc", "mapa", Article.EL, "", ""), null));
        assertThat(bad.get(0).id()).isNotNull();
        assertThat(w.stream().map(GenderSortWord::id).distinct()).hasSize(10);
    }

    @Test
    void judge() {
        List<GenderSortWord> words = GenderSortRules.normalizeWords(with(
                new WordInput(null, "agua", Article.EL, "", "Es femenina."), null));
        GenderSortSet set = new GenderSortSet(UUID.randomUUID(), "", words, 0, Instant.EPOCH, Instant.EPOCH);
        String agua = words.get(0).id().toString();

        GenderSortRules.Judgement right = GenderSortRules.judge(set, agua, Article.EL);
        assertThat(right.correct()).isTrue();
        assertThat(right.article()).isEqualTo(Article.EL);
        assertThat(right.note()).isEqualTo("Es femenina.");

        GenderSortRules.Judgement wrong = GenderSortRules.judge(set, agua, Article.LA);
        assertThat(wrong.correct()).isFalse();
        assertThat(wrong.article()).isEqualTo(Article.EL);
        assertThat(wrong.note()).isEqualTo("Es femenina.");

        String mesa = words.get(1).id().toString(); // rows(10)[1] = "mesa", LA
        assertThat(GenderSortRules.judge(set, mesa, Article.LA).correct()).isTrue();
        assertThat(GenderSortRules.judge(set, mesa, Article.EL).correct()).isFalse();

        assertThatThrownBy(() -> GenderSortRules.judge(set, UUID.randomUUID().toString(), Article.EL))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GenderSortRules.judge(set, "nope", Article.EL))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GenderSortRules.judge(set, agua, null))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void topic() {
        assertThat(GenderSortRules.normalizeTopic(null)).isEmpty();
        assertThat(GenderSortRules.normalizeTopic("  Comida  ")).isEqualTo("Comida");
        assertThatThrownBy(() -> GenderSortRules.normalizeTopic("x".repeat(61)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}

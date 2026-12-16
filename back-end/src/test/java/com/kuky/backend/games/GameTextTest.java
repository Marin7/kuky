package com.kuky.backend.games;

import com.kuky.backend.games.service.GameText;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spec 092: the character rules shared by the word games. */
class GameTextTest {

    @Test
    void fold_mapsAccentedVowels_keepsEnye() {
        assertThat(GameText.fold('Á')).isEqualTo('A');
        assertThat(GameText.fold('Ü')).isEqualTo('U');
        assertThat(GameText.fold('Ñ')).isEqualTo('Ñ');
        assertThat(GameText.fold('N')).isEqualTo('N');
        assertThat(GameText.fold("CANCIÓN PINGÜINO")).isEqualTo("CANCION PINGUINO");
    }

    @Test
    void collapse_trimsAndCollapses() {
        assertThat(GameText.collapse("  arco \t  iris ")).isEqualTo("arco iris");
    }

    @Test
    void normalizeWordText_withOneLetterMinimum() {
        assertThat(GameText.normalizeWordText("y", 1, 30, 1)).isEqualTo("Y");
        assertThat(GameText.normalizeWordText(" sándwich ", 1, 30, 1)).isEqualTo("SÁNDWICH");
        assertThat(GameText.normalizeWordText("arco   iris", 1, 30, 1)).isEqualTo("ARCO IRIS");
    }

    @Test
    void normalizeWordText_refusesBadInput() {
        assertThatThrownBy(() -> GameText.normalizeWordText("hola!", 1, 30, 1))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("!");
        assertThatThrownBy(() -> GameText.normalizeWordText("A--B", 1, 30, 1))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GameText.normalizeWordText("-AB", 1, 30, 1))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GameText.normalizeWordText("A".repeat(31), 1, 30, 1))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GameText.normalizeWordText(null, 1, 30, 1))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void normalizePlainText_cleansAndChecksLength() {
        assertThat(GameText.normalizePlainText(" una\npista\t", 200, true, "La pista")).isEqualTo("una pista");
        assertThat(GameText.normalizePlainText(null, 60, false, "El tema")).isEmpty();
        assertThatThrownBy(() -> GameText.normalizePlainText("  ", 200, true, "La pista"))
                .isInstanceOf(IllegalArgumentException.class).hasMessageStartingWith("La pista");
        assertThatThrownBy(() -> GameText.normalizePlainText("x".repeat(61), 60, false, "El tema"))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void normalizeGapSentence_oneGapAndKeepsText() {
        assertThat(GameText.normalizeGapSentence("Madrid  ____ en España. ", 120)).isEqualTo("Madrid ___ en España.");
        assertThat(GameText.normalizeGapSentence("___ las tres.", 120)).isEqualTo("___ las tres.");
        assertThat(GameText.normalizeGapSentence("La fiesta ___", 120)).isEqualTo("La fiesta ___");
        assertThat(GameText.normalizeGapSentence("¿Dónde\n___, Ana?", 120)).isEqualTo("¿Dónde ___, Ana?");
    }

    @Test
    void normalizeGapSentence_refusesWrongGaps() {
        for (String bad : new String[]{null, "", "Sin hueco.", "Solo __ dos.", "___ y ___.", "A ___ _ b.", "___ ."}) {
            assertThatThrownBy(() -> GameText.normalizeGapSentence(bad, 120))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Test
    void normalizeGapSentence_lengthLimit() {
        String ok = "a".repeat(116) + " ___";
        assertThat(GameText.normalizeGapSentence(ok, 120)).hasSize(120);
        assertThatThrownBy(() -> GameText.normalizeGapSentence("a" + ok, 120))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("120");
    }
}

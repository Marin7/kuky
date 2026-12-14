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
}

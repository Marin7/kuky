package com.kuky.backend.games;

import com.kuky.backend.games.service.GuessWordRules;
import com.kuky.backend.games.service.GuessWordRules.Move;
import com.kuky.backend.games.service.GuessWordRules.RoundState;
import com.kuky.backend.games.service.GuessWordRules.Status;
import com.kuky.backend.games.service.GuessWordRules.Tile;
import com.kuky.backend.games.service.GuessWordRules.TileKind;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class GuessWordRulesTest {

    private static List<Move> letters(String s) {
        List<Move> moves = new ArrayList<>();
        for (char c : s.toCharArray()) moves.add(Move.letter(String.valueOf(c)));
        return moves;
    }

    private static String pattern(RoundState st) {
        StringBuilder sb = new StringBuilder();
        for (Tile t : st.tiles()) {
            sb.append(switch (t.kind()) {
                case SPACE -> ' ';
                case HYPHEN -> '-';
                case LETTER -> t.ch() == null ? '_' : t.ch();
            });
        }
        return sb.toString();
    }

    // ---- normalizeWord ------------------------------------------------------------------------

    @Test
    void normalizeWord_upperCasesAndCollapses() {
        assertThat(GuessWordRules.normalizeWord("  canción ")).isEqualTo("CANCIÓN");
        assertThat(GuessWordRules.normalizeWord("año")).isEqualTo("AÑO");
        assertThat(GuessWordRules.normalizeWord("pingüino")).isEqualTo("PINGÜINO");
        assertThat(GuessWordRules.normalizeWord("arco    iris")).isEqualTo("ARCO IRIS");
        assertThat(GuessWordRules.normalizeWord("medio-día")).isEqualTo("MEDIO-DÍA");
    }

    @Test
    void normalizeWord_namesBadCharacters() {
        assertThatThrownBy(() -> GuessWordRules.normalizeWord("hola!"))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("!");
        assertThatThrownBy(() -> GuessWordRules.normalizeWord("abc123"))
                .hasMessageContaining("1 2 3");
    }

    @Test
    void normalizeWord_rejectsLengthAndSeparators() {
        for (String bad : new String[]{"a", "", "   ", "x".repeat(31), "A--B", "A -B", "-AB", "AB-", "A-"}) {
            assertThatThrownBy(() -> GuessWordRules.normalizeWord(bad))
                    .as(bad).isInstanceOf(IllegalArgumentException.class);
        }
        assertThat(GuessWordRules.normalizeWord("x".repeat(30))).hasSize(30);
        assertThat(GuessWordRules.normalizeWord("a b c d")).isEqualTo("A B C D");
    }

    @Test
    void normalizeDescription_cleansAndLimits() {
        assertThat(GuessWordRules.normalizeDescription("  Un\tave\n que  nada ")).isEqualTo("Un ave que nada");
        assertThatThrownBy(() -> GuessWordRules.normalizeDescription(" \n ")).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.normalizeDescription("y".repeat(301)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void letterCount_ignoresSeparators() {
        assertThat(GuessWordRules.letterCount("ARCO IRIS")).isEqualTo(8);
        assertThat(GuessWordRules.letterCount("MEDIO-DÍA")).isEqualTo(8);
    }

    // ---- play ---------------------------------------------------------------------------------

    @Test
    void start_hidesEverything() {
        RoundState st = GuessWordRules.play("MARIPOSA", List.of());
        assertThat(st.status()).isEqualTo(Status.PLAYING);
        assertThat(st.livesLeft()).isEqualTo(6);
        assertThat(pattern(st)).isEqualTo("________");
        assertThat(st.word()).isNull();
        assertThat(st.found()).isNull();
        assertThat(st.lastMove()).isNull();
    }

    @Test
    void hit_revealsAllOccurrences_missCostsALife() {
        RoundState st = GuessWordRules.play("MARIPOSA", letters("AT"));
        assertThat(pattern(st)).isEqualTo("_A_____A");
        assertThat(st.livesLeft()).isEqualTo(5);
        assertThat(st.tried()).extracting(GuessWordRules.TriedLetter::correct).containsExactly(true, false);
        assertThat(st.lastMove().type()).isEqualTo("LETTER");
        assertThat(st.lastMove().occurrences()).isZero();
        assertThat(st.word()).isNull();
    }

    @Test
    void repeatedLetter_isFree() {
        RoundState st = GuessWordRules.play("MARIPOSA", letters("TT"));
        assertThat(st.livesLeft()).isEqualTo(5);
        assertThat(st.tried()).hasSize(1);
        assertThat(st.lastMove().type()).isEqualTo("IGNORED");
    }

    @Test
    void baseVowelRevealsAccentedForms_butNotÑ() {
        assertThat(pattern(GuessWordRules.play("CANCIÓN", letters("O")))).isEqualTo("_____Ó_");
        assertThat(pattern(GuessWordRules.play("PINGÜINO", letters("U")))).isEqualTo("____Ü___");
        assertThat(pattern(GuessWordRules.play("ÁRBOL", letters("A")))).isEqualTo("Á____");
        RoundState n = GuessWordRules.play("AÑO", letters("N"));
        assertThat(pattern(n)).isEqualTo("___");
        assertThat(n.livesLeft()).isEqualTo(5);
        assertThat(pattern(GuessWordRules.play("AÑO", letters("Ñ")))).isEqualTo("_Ñ_");
        assertThat(pattern(GuessWordRules.play("CANCIÓN", letters("Ñ")))).isEqualTo("_______");
    }

    @Test
    void lowerCaseAndAccentedLetterMovesAreFolded() {
        RoundState st = GuessWordRules.play("CANCIÓN", List.of(Move.letter("ó"), Move.letter("c")));
        assertThat(pattern(st)).isEqualTo("C__C_Ó_");
    }

    @Test
    void lastLetter_wins() {
        RoundState st = GuessWordRules.play("MARIPOSA", letters("MARIPOS"));
        assertThat(st.status()).isEqualTo(Status.WON);
        assertThat(st.word()).isEqualTo("MARIPOSA");
        assertThat(st.found()).containsOnly(true);
        assertThat(st.livesLeft()).isEqualTo(6);
    }

    @Test
    void sixMisses_lose_andShowWordWithFoundMask() {
        RoundState st = GuessWordRules.play("MARIPOSA", letters("ATBCDEF"));
        assertThat(st.status()).isEqualTo(Status.LOST);
        assertThat(st.livesLeft()).isZero();
        assertThat(st.word()).isEqualTo("MARIPOSA");
        assertThat(pattern(st)).isEqualTo("MARIPOSA");
        assertThat(st.found()).containsExactly(false, true, false, false, false, false, false, true);
    }

    @Test
    void movesAfterTheEnd_areIgnored() {
        RoundState st = GuessWordRules.play("MARIPOSA", letters("TBCDEFGHJ"));
        assertThat(st.status()).isEqualTo(Status.LOST);
        assertThat(st.tried()).hasSize(6);
    }

    @Test
    void resolver_rightIgnoringCaseAndAccents_wins() {
        RoundState st = GuessWordRules.play("CANCIÓN", List.of(Move.letter("C"), Move.word("  cancion ")));
        assertThat(st.status()).isEqualTo(Status.WON);
        assertThat(st.lastMove().correct()).isTrue();
        assertThat(st.found()).containsExactly(true, false, false, true, false, false, false);
        assertThat(GuessWordRules.play("ARCO IRIS", List.of(Move.word("arco   iris"))).status())
                .isEqualTo(Status.WON);
    }

    @Test
    void resolver_nIsNotÑ() {
        RoundState st = GuessWordRules.play("AÑO", List.of(Move.word("ano")));
        assertThat(st.status()).isEqualTo(Status.PLAYING);
        assertThat(st.livesLeft()).isEqualTo(5);
    }

    @Test
    void resolver_wrongCostsOneLife_repeatIsFree_revealsNothing() {
        RoundState st = GuessWordRules.play("MARIPOSA",
                List.of(Move.word("gato"), Move.word("GATO"), Move.word("gató")));
        assertThat(st.livesLeft()).isEqualTo(5);
        assertThat(st.wrongWords()).containsExactly("GATO");
        assertThat(st.lastMove().type()).isEqualTo("IGNORED");
        assertThat(pattern(st)).isEqualTo("________");
    }

    @Test
    void resolver_wrongOnLastLife_loses() {
        List<Move> moves = new ArrayList<>(letters("TBCDE"));
        moves.add(Move.word("perro"));
        RoundState st = GuessWordRules.play("MARIPOSA", moves);
        assertThat(st.status()).isEqualTo(Status.LOST);
        assertThat(st.word()).isEqualTo("MARIPOSA");
    }

    @Test
    void spacesAndHyphens_areShownAndNeverGuessed() {
        RoundState st = GuessWordRules.play("ARCO IRIS", List.of());
        assertThat(st.tiles().get(4).kind()).isEqualTo(TileKind.SPACE);
        assertThat(pattern(st)).isEqualTo("____ ____");
        RoundState won = GuessWordRules.play("ARCO IRIS", letters("ARCOIS"));
        assertThat(won.status()).isEqualTo(Status.WON);
        assertThat(pattern(GuessWordRules.play("MEDIO-DÍA", List.of()))).isEqualTo("_____-___");
    }

    @Test
    void invalidMoves_throw() {
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", List.of(new Move("A", "B"))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", List.of(new Move(null, null))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", List.of(Move.letter("AB"))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", List.of(Move.letter("1"))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", List.of(Move.word("  "))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", List.of(Move.word("gato!"))))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> GuessWordRules.play("MARIPOSA", letters("A".repeat(61))))
                .isInstanceOf(IllegalArgumentException.class);
    }
}

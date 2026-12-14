package com.kuky.backend.games;

import com.kuky.backend.games.model.WheelLetter;
import com.kuky.backend.games.model.WheelLetter.Mode;
import com.kuky.backend.games.service.LetterWheelRules;
import com.kuky.backend.games.service.LetterWheelRules.Answer;
import com.kuky.backend.games.service.LetterWheelRules.Close;
import com.kuky.backend.games.service.LetterWheelRules.Match;
import com.kuky.backend.games.service.LetterWheelRules.Judgement;
import com.kuky.backend.games.service.LetterWheelRules.LetterInput;
import com.kuky.backend.games.service.LetterWheelRules.LetterResult;
import com.kuky.backend.games.service.LetterWheelRules.State;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spec 092: the rules of "La rueda de letras". */
class LetterWheelRulesTest {

    /** Ten valid rows, A–J, plus any extra rows. */
    private static List<LetterInput> rows(LetterInput... extra) {
        String[][] base = {
                {"A", "ÁRBOL"}, {"B", "BARCO"}, {"C", "CASA"}, {"D", "DIENTE"}, {"E", "ESCUELA"},
                {"F", "FLOR"}, {"G", "GATO"}, {"H", "HELADO"}, {"I", "ISLA"}, {"J", "JARDÍN"}};
        List<LetterInput> list = new ArrayList<>();
        for (String[] r : base) list.add(new LetterInput(r[0], Mode.STARTS, r[1], "Pista de " + r[1]));
        list.addAll(List.of(extra));
        return list;
    }

    private static List<WheelLetter> wheel() {
        return LetterWheelRules.normalizeLetters(rows(
                new LetterInput("Ñ", Mode.CONTAINS, "España", "País donde está Madrid.")));
    }

    private static LetterResult result(Judgement j, char letter) {
        return j.letters().stream().filter(l -> l.letter() == letter).findFirst().orElseThrow();
    }

    // ---- Fit --------------------------------------------------------------------------------

    @Test
    void fit_foldsAccents_keepsEnyeApart() {
        assertThat(LetterWheelRules.wordFitsLetter("ÁRBOL", 'A', Mode.STARTS)).isTrue();
        assertThat(LetterWheelRules.wordFitsLetter("ESPAÑA", 'Ñ', Mode.CONTAINS)).isTrue();
        assertThat(LetterWheelRules.wordFitsLetter("ESPAÑA", 'N', Mode.CONTAINS)).isFalse();
        assertThat(LetterWheelRules.wordFitsLetter("ÑANDÚ", 'N', Mode.STARTS)).isFalse();
        assertThat(LetterWheelRules.wordFitsLetter("ÑANDÚ", 'Ñ', Mode.STARTS)).isTrue();
        assertThat(LetterWheelRules.wordFitsLetter("CABRA", 'B', Mode.CONTAINS)).isTrue();
        assertThat(LetterWheelRules.wordFitsLetter("PINGÜINO", 'U', Mode.CONTAINS)).isTrue();
    }

    @Test
    void normalize_refusesWordThatDoesNotFit_namingTheLetter() {
        List<LetterInput> in = rows();
        in.set(1, new LetterInput("B", Mode.STARTS, "CASA", "Una pista"));
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(in))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageStartingWith("Letra B:")
                .hasMessageContaining("no empieza por B");
    }

    // ---- Teacher input ----------------------------------------------------------------------

    @Test
    void normalize_needsAtLeastTenLetters() {
        List<LetterInput> nine = rows().subList(0, 9);
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(nine))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("al menos 10 letras (tiene 9)");
        assertThat(LetterWheelRules.normalizeLetters(rows())).hasSize(10);
    }

    @Test
    void normalize_refusesDuplicateOrAccentedLetter() {
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(
                rows(new LetterInput("a", Mode.CONTAINS, "CASA", "Otra pista"))))
                .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("repetida");
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(
                rows(new LetterInput("Á", Mode.STARTS, "ÁRBOL", "Pista"))))
                .isInstanceOf(IllegalArgumentException.class);
    }

    @Test
    void normalize_upperCasesAndSortsWithEnyeAfterN() {
        List<LetterInput> in = rows(
                new LetterInput("o", null, "ojo", "Con él vemos."),
                new LetterInput("ñ", Mode.CONTAINS, "españa", "País."),
                new LetterInput("n", Mode.STARTS, "naranja", "Fruta."));
        in.set(1, new LetterInput("b", Mode.STARTS, "barco", "Navega."));
        List<WheelLetter> out = LetterWheelRules.normalizeLetters(in);
        assertThat(out).extracting(WheelLetter::letter)
                .containsExactly('A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'N', 'Ñ', 'O');
        assertThat(out.get(1).word()).isEqualTo("BARCO");
        assertThat(out.get(12).mode()).isEqualTo(Mode.STARTS);
        assertThat(out.get(11).word()).isEqualTo("ESPAÑA");
    }

    @Test
    void normalize_checksClueAndTopic() {
        List<LetterInput> in = rows();
        in.set(0, new LetterInput("A", Mode.STARTS, "ÁRBOL", "  "));
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(in))
                .isInstanceOf(IllegalArgumentException.class).hasMessageStartingWith("Letra A:");
        in.set(0, new LetterInput("A", Mode.STARTS, "ÁRBOL", "x".repeat(201)));
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(in))
                .isInstanceOf(IllegalArgumentException.class);
        assertThat(LetterWheelRules.normalizeTopic(null)).isEmpty();
        assertThatThrownBy(() -> LetterWheelRules.normalizeTopic("x".repeat(61)))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // ---- Matching ---------------------------------------------------------------------------

    @Test
    void matching_ignoresCaseAccentsAndSpaces_butNotEnye() {
        assertThat(LetterWheelRules.isRight("arbol", "ÁRBOL")).isTrue();
        assertThat(LetterWheelRules.isRight("  arbol ", "ÁRBOL")).isTrue();
        assertThat(LetterWheelRules.isRight("espana", "ESPAÑA")).isFalse();
        assertThat(LetterWheelRules.isRight("arbol1", "ÁRBOL")).isFalse();
        assertThat(LetterWheelRules.isRight("ARCO   IRIS", "ARCO IRIS")).isTrue();
        assertThat(LetterWheelRules.isRight("arcoiris", "ARCO IRIS")).isFalse();
    }

    // ---- Judging ----------------------------------------------------------------------------

    @Test
    void judge_whilePlaying_revealsOnlyWrongWords() {
        Judgement j = LetterWheelRules.judge(wheel(),
                List.of(new Answer("A", "arbol"), new Answer("B", "bote")), false);
        assertThat(j.finished()).isFalse();
        assertThat(j.right()).isEqualTo(1);
        assertThat(j.wrong()).isEqualTo(1);
        assertThat(j.pending()).isEqualTo(9);
        assertThat(result(j, 'A')).isEqualTo(new LetterResult('A', State.RIGHT, null, null));
        assertThat(result(j, 'B')).isEqualTo(new LetterResult('B', State.WRONG, "BARCO", null));
        assertThat(result(j, 'C')).isEqualTo(new LetterResult('C', State.PENDING, null, null));
    }

    @Test
    void judge_withEnd_revealsEveryWord_andGivenOnlyWhenAnswered() {
        Judgement j = LetterWheelRules.judge(wheel(), List.of(new Answer("ñ", " espana ")), true);
        assertThat(j.finished()).isTrue();
        assertThat(result(j, 'Ñ')).isEqualTo(new LetterResult('Ñ', State.WRONG, "ESPAÑA", "espana"));
        assertThat(result(j, 'C')).isEqualTo(new LetterResult('C', State.PENDING, "CASA", null));
    }

    @Test
    void judge_finishesWhenEveryLetterIsAnswered() {
        List<WheelLetter> w = wheel();
        List<Answer> all = new ArrayList<>();
        for (WheelLetter l : w) all.add(new Answer(String.valueOf(l.letter()), l.word().toLowerCase()));
        Judgement j = LetterWheelRules.judge(w, all, false);
        assertThat(j.finished()).isTrue();
        assertThat(j.right()).isEqualTo(11);
        assertThat(j.pending()).isZero();
    }

    @Test
    void judge_refusesInvalidHistory() {
        List<WheelLetter> w = wheel();
        assertThatThrownBy(() -> LetterWheelRules.judge(w,
                List.of(new Answer("A", "x"), new Answer("a", "y")), false))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> LetterWheelRules.judge(w, List.of(new Answer("Z", "zapato")), false))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> LetterWheelRules.judge(w, List.of(new Answer("A", "  ")), false))
                .isInstanceOf(IllegalArgumentException.class);
        List<Answer> tooMany = new ArrayList<>();
        for (int i = 0; i < 12; i++) tooMany.add(new Answer("A", "x"));
        assertThatThrownBy(() -> LetterWheelRules.judge(w, tooMany, false))
                .isInstanceOf(IllegalArgumentException.class);
    }

    // ---- Other accepted answers ---------------------------------------------------------------

    private static List<LetterInput> rowsWithAlternatives(List<String> alternatives) {
        List<LetterInput> in = rows();
        in.set(1, new LetterInput("B", Mode.STARTS, "BARCO", "Navega.", alternatives));
        return in;
    }

    @Test
    void alternatives_areNormalized_deduplicated_andBlankSkipped() {
        List<WheelLetter> w = LetterWheelRules.normalizeLetters(rowsWithAlternatives(
                java.util.Arrays.asList(" bote ", "", null, "BOTE", "barco", "Bajel")));
        WheelLetter b = w.stream().filter(l -> l.letter() == 'B').findFirst().orElseThrow();
        assertThat(b.word()).isEqualTo("BARCO");
        assertThat(b.alternatives()).containsExactly("BOTE", "BAJEL");
        assertThat(w.get(0).alternatives()).isEmpty();
    }

    @Test
    void alternatives_mustFitTheLetter_andAreLimited() {
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(rowsWithAlternatives(List.of("NAVE"))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Letra B: «NAVE» no empieza por B.");
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(rowsWithAlternatives(List.of("bo7e"))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageStartingWith("Letra B: otra respuesta «bo7e»: ");
        assertThatThrownBy(() -> LetterWheelRules.normalizeLetters(rowsWithAlternatives(
                List.of("BOTE", "BAJEL", "BARCA", "BALSA", "BERGANTÍN"))))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessage("Letra B: como máximo 4 otras respuestas aceptadas.");
    }

    @Test
    void judge_acceptsAnyAlternative_andShowsThemOnlyOnceFinished() {
        List<WheelLetter> w = LetterWheelRules.normalizeLetters(rowsWithAlternatives(List.of("bote", "bajel")));
        Judgement playing = LetterWheelRules.judge(w, List.of(new Answer("B", "Bóte")), false);
        assertThat(result(playing, 'B')).isEqualTo(new LetterResult('B', State.RIGHT, null, null));

        Judgement done = LetterWheelRules.judge(w, List.of(new Answer("B", "bajel")), true);
        assertThat(result(done, 'B')).isEqualTo(
                new LetterResult('B', State.RIGHT, "BARCO", "bajel", List.of("BOTE", "BAJEL")));
        assertThat(result(done, 'A').alternatives()).isEmpty();
    }

    // ---- Close answers ("¡Casi!") -------------------------------------------------------------

    private static Match match(String answer, String word, String... alternatives) {
        char letter = LetterWheelRules.matchKey(word).charAt(0);
        return LetterWheelRules.match(answer, new WheelLetter(letter, Mode.STARTS, word, "Pista", List.of(alternatives)));
    }

    @Test
    void match_exactBeatsClose_andWrongStaysWrong() {
        assertThat(match("Escuela", "ESCUELA")).isEqualTo(new Match(true, null, null));
        assertThat(match("pizarra", "ESCUELA")).isEqualTo(new Match(false, null, null));
        assertThat(match("  ", "ESCUELA").right()).isFalse();
    }

    @Test
    void match_forgivesOneTypo_onWordsOfFiveLettersOrMore() {
        assertThat(match("escuala", "ESCUELA")).isEqualTo(new Match(true, Close.TYPO, "ESCUELA"));   // changed
        assertThat(match("escuelaa", "ESCUELA")).isEqualTo(new Match(true, Close.TYPO, "ESCUELA"));  // added
        assertThat(match("escula", "ESCUELA")).isEqualTo(new Match(true, Close.TYPO, "ESCUELA"));    // removed
        assertThat(match("dinete", "DIENTE")).isEqualTo(new Match(true, Close.TYPO, "DIENTE"));      // swapped
        assertThat(match("cesaron", "CASERÓN").right()).isFalse();                                   // two changes
        assertThat(match("gata", "GATO").right()).isFalse();                                         // too short
        assertThat(match("pato", "GATO").right()).isFalse();
        assertThat(match("escualaa", "ESCUELA").right()).isFalse();
    }

    @Test
    void match_neverTakesNForEnye() {
        assertThat(match("espana", "ESPAÑA").right()).isFalse();
        assertThat(match("ñaranja", "NARANJA").right()).isFalse();
        assertThat(match("espaa", "ESPAÑA")).isEqualTo(new Match(true, Close.TYPO, "ESPAÑA"));
    }

    @Test
    void match_forgivesSingularOrPlural_inBothDirections() {
        assertThat(match("gatos", "GATO")).isEqualTo(new Match(true, Close.PLURAL, "GATO"));
        assertThat(match("flores", "FLOR")).isEqualTo(new Match(true, Close.PLURAL, "FLOR"));
        assertThat(match("lápices", "LÁPIZ")).isEqualTo(new Match(true, Close.PLURAL, "LÁPIZ"));
        assertThat(match("canciones", "CANCIÓN")).isEqualTo(new Match(true, Close.PLURAL, "CANCIÓN"));
        assertThat(match("tijera", "TIJERAS")).isEqualTo(new Match(true, Close.PLURAL, "TIJERAS"));
        assertThat(match("lapiz", "LÁPICES")).isEqualTo(new Match(true, Close.PLURAL, "LÁPICES"));
        assertThat(match("flors", "FLOR").right()).isFalse();
        assertThat(match("me", "MES").right()).isFalse();
    }

    @Test
    void match_alsoComparesWithTheOtherAcceptedAnswers() {
        assertThat(match("buqes", "BARCO", "BUQUE")).isEqualTo(new Match(false, null, null));
        assertThat(match("buques", "BARCO", "BUQUE")).isEqualTo(new Match(true, Close.PLURAL, "BUQUE"));
        assertThat(match("barcas", "BARCO", "BARCA")).isEqualTo(new Match(true, Close.PLURAL, "BARCA"));
    }

    @Test
    void judge_closeAnswer_isRight_andSaysWhatItWasCloseTo() {
        Judgement j = LetterWheelRules.judge(wheel(),
                List.of(new Answer("E", "escuala"), new Answer("G", "gatos")), false);
        assertThat(j.right()).isEqualTo(2);
        assertThat(result(j, 'E')).isEqualTo(
                new LetterResult('E', State.RIGHT, null, null, List.of(), Close.TYPO, "ESCUELA"));
        assertThat(result(j, 'G').close()).isEqualTo(Close.PLURAL);
        assertThat(result(j, 'A').close()).isNull();
    }
}

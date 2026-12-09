package com.kuky.backend.lessons;

import com.kuky.backend.lessons.model.VocabularyWord;
import com.kuky.backend.lessons.service.Vocabulary;
import org.junit.jupiter.api.Test;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Spec 084: the pure rules of a page's vocabulary list. */
class VocabularyTest {

    private static VocabularyWord w(String id, String es, String ro, String en) {
        return new VocabularyWord(id, es, ro, en);
    }

    private static List<VocabularyWord> norm(VocabularyWord... words) {
        return Vocabulary.normalize(Arrays.asList(words));
    }

    @Test
    void emptyAndNullListsAreEmpty() {
        assertEquals(List.of(), Vocabulary.normalize(List.of()));
        assertEquals(List.of(), Vocabulary.normalize(null));
    }

    @Test
    void cleansTextsAndStoresMissingTranslationsAsEmpty() {
        VocabularyWord out = norm(w(null, "  el   pasillo ", "\thol\n", null)).get(0);
        assertEquals("el pasillo", out.es());
        assertEquals("hol", out.ro());
        assertEquals("", out.en());
    }

    @Test
    void sixtyCharactersAreAllowedSixtyOneAreNot() {
        String sixty = "a".repeat(60);
        assertEquals(sixty, norm(w(null, sixty, sixty, sixty)).get(0).es());
        assertThrows(IllegalArgumentException.class, () -> norm(w(null, sixty + "b", "x", "")));
        assertThrows(IllegalArgumentException.class, () -> norm(w(null, "casa", sixty + "b", "")));
        assertThrows(IllegalArgumentException.class, () -> norm(w(null, "casa", "", sixty + "b")));
    }

    @Test
    void spanishIsRequired() {
        assertThrows(IllegalArgumentException.class, () -> norm(w(null, "   ", "hol", "")));
        assertThrows(IllegalArgumentException.class, () -> norm(w(null, null, "hol", "")));
        assertThrows(IllegalArgumentException.class, () -> Vocabulary.normalize(Arrays.asList((VocabularyWord) null)));
    }

    @Test
    void atLeastOneTranslationIsRequiredAndWhitespaceCountsAsNone() {
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                () -> norm(w(null, "casa", "  ", null)));
        assertTrue(e.getMessage().contains("casa"));
        assertEquals("house", norm(w(null, "casa", " ", "house")).get(0).en());
    }

    @Test
    void duplicatesIgnoreCaseAndSpacesButAccentsCount() {
        IllegalArgumentException e = assertThrows(IllegalArgumentException.class,
                () -> norm(w(null, "el pasillo", "hol", ""), w(null, " El  Pasillo", "", "hallway")));
        assertTrue(e.getMessage().contains("ya está en la lista"));
        assertEquals(2, norm(w(null, "papá", "tata", ""), w(null, "papa", "cartof", "")).size());
    }

    @Test
    void twentyWordsAreAllowedTwentyOneAreNot() {
        List<VocabularyWord> words = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            words.add(w(null, "palabra " + i, "cuvânt", ""));
        }
        assertEquals(20, Vocabulary.normalize(words).size());
        words.add(w(null, "otra", "alta", ""));
        assertThrows(IllegalArgumentException.class, () -> Vocabulary.normalize(words));
    }

    @Test
    void keepsValidIdsAndAssignsNewOnesOtherwise() {
        String id = UUID.randomUUID().toString();
        List<VocabularyWord> out = norm(
                w(id, "uno", "unu", ""),
                w(null, "dos", "doi", ""),
                w("not-a-uuid", "tres", "trei", ""),
                w(id, "cuatro", "patru", ""));
        assertEquals(id, out.get(0).id());
        UUID.fromString(out.get(1).id());
        UUID.fromString(out.get(2).id());
        assertNotEquals(id, out.get(3).id()); // a repeated id is replaced
        assertEquals(4, out.stream().map(VocabularyWord::id).distinct().count());
    }

    @Test
    void keepsTheSubmittedOrder() {
        List<VocabularyWord> out = norm(w(null, "c", "c", ""), w(null, "a", "a", ""), w(null, "b", "b", ""));
        assertEquals(List.of("c", "a", "b"), out.stream().map(VocabularyWord::es).toList());
    }

    @Test
    void normalizingTwiceIsStable() {
        List<VocabularyWord> once = norm(w(null, " casa ", "casă", "house"));
        assertEquals(once, Vocabulary.normalize(once));
    }
}

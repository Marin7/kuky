package com.kuky.backend.games;

import com.kuky.backend.games.model.OddOneOutGroup;
import com.kuky.backend.games.model.OddOneOutSet;
import com.kuky.backend.games.service.OddOneOutRules;
import com.kuky.backend.games.service.OddOneOutRules.GroupInput;
import com.kuky.backend.games.service.OddOneOutRules.ItemInput;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Spec 095: the rules of "El intruso". */
class OddOneOutRulesTest {

    private static List<ItemInput> items(String... texts) {
        return Arrays.stream(texts).map(t -> new ItemInput(null, t)).toList();
    }

    private static GroupInput group(String... texts) {
        return new GroupInput(null, items(texts), 2, "");
    }

    /** Five valid groups, with {@code first} in place of the first one. */
    private static List<GroupInput> set(GroupInput first) {
        List<GroupInput> rows = new ArrayList<>();
        rows.add(first);
        IntStream.range(1, 5).forEach(i -> rows.add(group("a" + i, "b" + i, "c" + i, "d" + i)));
        return rows;
    }

    private static OddOneOutGroup first(GroupInput g) {
        return OddOneOutRules.normalizeGroups(set(g)).get(0);
    }

    private static void refused(GroupInput g, String startsWith) {
        assertThatThrownBy(() -> OddOneOutRules.normalizeGroups(set(g)))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageStartingWith(startsWith);
    }

    @Test
    void items_areTrimmedAndKeepCaseAndAccents() {
        OddOneOutGroup g = first(group("  Perú ", "a   ver", "c", "d"));
        assertThat(g.items()).extracting("text").containsExactly("Perú", "a ver", "c", "d");
    }

    @Test
    void items_badTextsAreRefused() {
        for (String bad : new String[]{"", "x".repeat(41), "sí, claro", "*mesa*", "a|b"}) {
            refused(group("a", bad, "c", "d"), "Grupo 1, elemento 2:");
        }
    }

    @Test
    void groups_needFourItemsAndAnIntruder() {
        refused(group("a", "b", "c"), "Grupo 1: necesita exactamente 4");
        refused(group("a", "b", "c", "d", "e"), "Grupo 1: necesita exactamente 4");
        for (Integer bad : new Integer[]{null, -1, 4}) {
            refused(new GroupInput(null, items("a", "b", "c", "d"), bad, ""), "Grupo 1: marca");
        }
        refused(new GroupInput(null, items("a", "b", "c", "d"), 0, "x".repeat(201)), "Grupo 1: La explicación");
        assertThat(first(new GroupInput(null, items("a", "b", "c", "d"), 0, null)).explanation()).isEmpty();
    }

    @Test
    void duplicates_ignoreAccentsAndCase_butKeepTheEnye() {
        refused(group("Café", "b", "cafe", "d"), "Grupo 1: los elementos 1 y 3");
        first(group("año", "ano", "c", "d"));
        first(group("haber", "a ver", "c", "d"));
    }

    @Test
    void count_isFiveToThirty() {
        for (int n : new int[]{4, 31}) {
            List<GroupInput> rows = IntStream.range(0, n).mapToObj(i -> group("a", "b", "c", "d")).toList();
            assertThatThrownBy(() -> OddOneOutRules.normalizeGroups(rows)).hasMessageContaining("tiene " + n);
        }
        for (int n : new int[]{5, 30}) {
            List<GroupInput> rows = IntStream.range(0, n).mapToObj(i -> group("a", "b", "c", "d")).toList();
            assertThat(OddOneOutRules.normalizeGroups(rows)).hasSize(n);
        }
    }

    @Test
    void ids_areKeptWhenValidAndUnique_elseAssigned() {
        UUID keptGroup = UUID.randomUUID();
        UUID keptItem = UUID.randomUUID();
        GroupInput g = new GroupInput(keptGroup.toString(), List.of(
                new ItemInput(keptItem.toString(), "a"), new ItemInput(keptGroup.toString(), "b"),
                new ItemInput("abc", "c"), new ItemInput(keptItem.toString(), "d")), 3, "");
        OddOneOutGroup out = first(g);
        assertThat(out.id()).isEqualTo(keptGroup);
        assertThat(out.items().get(0).id()).isEqualTo(keptItem);
        assertThat(out.items()).extracting("id").doesNotHaveDuplicates().doesNotContain(keptGroup);
        assertThat(out.intruderId()).isEqualTo(out.items().get(3).id()).isNotEqualTo(keptItem);
        assertThat(out.intruderIndex()).isEqualTo(3);
    }

    @Test
    void judge() {
        List<OddOneOutGroup> groups = OddOneOutRules.normalizeGroups(
                set(new GroupInput(null, items("a", "b", "mesa", "d"), 2, "No es un animal.")));
        OddOneOutSet s = new OddOneOutSet(UUID.randomUUID(), "", groups, 0, Instant.now(), Instant.now());
        OddOneOutGroup g = groups.get(0);
        String gid = g.id().toString();
        var right = OddOneOutRules.judge(s, gid, g.items().get(2).id().toString());
        assertThat(right.correct()).isTrue();
        var wrong = OddOneOutRules.judge(s, gid, g.items().get(0).id().toString());
        assertThat(wrong.correct()).isFalse();
        assertThat(wrong.intruderId()).isEqualTo(g.intruderId());
        assertThat(wrong.explanation()).isEqualTo("No es un animal.");
        String otherItem = groups.get(1).items().get(0).id().toString();
        for (String[] bad : new String[][]{{UUID.randomUUID().toString(), otherItem}, {"abc", otherItem},
                {gid, UUID.randomUUID().toString()}, {gid, otherItem}}) {
            assertThatThrownBy(() -> OddOneOutRules.judge(s, bad[0], bad[1]))
                    .isInstanceOf(IllegalArgumentException.class);
        }
    }

    @Test
    void topic() {
        assertThat(OddOneOutRules.normalizeTopic(null)).isEmpty();
        assertThatThrownBy(() -> OddOneOutRules.normalizeTopic("x".repeat(61)))
                .isInstanceOf(IllegalArgumentException.class);
    }
}

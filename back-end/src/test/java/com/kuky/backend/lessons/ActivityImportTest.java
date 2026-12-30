package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.dto.ImportProblem;
import com.kuky.backend.lessons.service.ActivityImport;
import com.kuky.backend.lessons.service.ActivityImportInstructions;
import org.junit.jupiter.api.Test;

import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Spec 090: the pure parser/validator of activity import documents. */
class ActivityImportTest {

    private static final ObjectMapper M = new ObjectMapper();

    private static ActivityImport.Result parse(String json) {
        return ActivityImport.parse(json);
    }

    private static ActivityImport.Plan ok(String json) {
        ActivityImport.Result r = parse(json);
        assertTrue(r.ok(), () -> "unexpected problems: " + r.problems());
        assertNotNull(r.plan());
        return r.plan();
    }

    private static List<String> paths(ActivityImport.Result r) {
        return r.problems().stream().map(ImportProblem::path).toList();
    }

    private static boolean has(ActivityImport.Result r, String path, String fragment) {
        return r.problems().stream().anyMatch(p -> p.path().equals(path) && p.message().contains(fragment));
    }

    /** A document with the given kind fields and blocks; header always valid. */
    private static String doc(String kind, String blocks, String fields) {
        return "{\"format\":\"kuky-activity\",\"version\":1,\"kind\":\"" + kind + "\",\"prompt\":\"P\","
                + "\"blocks\":[" + blocks + "]" + (fields.isEmpty() ? "" : "," + fields) + "}";
    }

    private static String button(String id, String label) {
        return "{\"id\":\"" + id + "\",\"type\":\"BUTTON\",\"label\":\"" + label + "\"}";
    }

    private static final String QUESTION = doc("QUESTION",
            button("a", "Sí") + "," + button("b", "No"), "\"answers\":[\"a\",\"b\"],\"correct\":\"b\"");

    /** Swaps the plan's provisional ids for fresh "real" ones, as the service does. */
    private static Map<UUID, UUID> realIds(ActivityImport.Plan plan) {
        Map<UUID, UUID> real = new HashMap<>();
        plan.blocks().forEach(b -> real.put(b.id(), UUID.randomUUID()));
        real.put(plan.activityId(), UUID.randomUUID());
        return real;
    }

    // ---- foundation -----------------------------------------------------------------------------------

    @Test
    void codeFenceIsStripped() {
        ok("```json\n" + QUESTION + "\n```");
        ok("```\n" + QUESTION + "\n```");
    }

    @Test
    void proseIsNotJson_withLineAndColumn() {
        ActivityImport.Result r = parse("Aquí tienes la actividad:\n{}");
        assertEquals(1, r.problems().size());
        assertTrue(r.problems().get(0).path().startsWith("línea 1, columna"));
        assertTrue(r.problems().get(0).message().contains("JSON"));
    }

    @Test
    void severalActivitiesAreRefused() {
        assertTrue(has(parse("[" + QUESTION + "," + QUESTION + "]"), "$", "una sola actividad"));
        assertTrue(has(parse("{\"activities\":[" + QUESTION + "]}"), "$", "una sola actividad"));
    }

    @Test
    void versionAndFormatAndKind() {
        assertTrue(has(parse(QUESTION.replace("\"version\":1", "\"version\":2")), "version", "se admite la 1"));
        assertTrue(has(parse(QUESTION.replace("\"version\":1,", "")), "version", "Falta"));
        assertTrue(has(parse(QUESTION.replace("kuky-activity", "otro")), "format", "kuky-activity"));
        ok(QUESTION.replace("\"format\":\"kuky-activity\",", ""));
        assertTrue(has(parse(QUESTION.replace("QUESTION", "QUIZ")), "kind", "QUESTION"));
    }

    @Test
    void emptyAndTooLong() {
        assertTrue(has(parse("   "), "$", "Pega"));
        assertTrue(has(parse(" ".repeat(10) + "x".repeat(ActivityImport.MAX_TEXT_LENGTH + 1)), "$", "200000"));
    }

    @Test
    void blockIds_duplicateMalformedReserved() {
        ActivityImport.Result r = parse(doc("QUESTION",
                button("a", "Sí") + "," + button("a", "No") + "," + button("x y", "Z") + ","
                        + button("activity", "W"),
                "\"answers\":[\"a\"],\"correct\":\"a\""));
        assertTrue(has(r, "blocks[1].id", "repetido"));
        assertTrue(has(r, "blocks[2].id", "letras"));
        assertTrue(has(r, "blocks[3].id", "reservado"));
    }

    @Test
    void buttonLabelTooLong_isReportedAtTheBlock() {
        ActivityImport.Result r = parse(doc("QUESTION",
                button("a", "x".repeat(41)) + "," + button("b", "No"), "\"answers\":[\"a\",\"b\"],\"correct\":\"b\""));
        assertTrue(has(r, "blocks[0]", "40"));
    }

    @Test
    void plainText_linesBecomeParagraphs_formattingIsLiteral() {
        ActivityImport.Plan plan = ok(doc("SORT",
                "{\"id\":\"t1\",\"type\":\"TEXT\",\"text\":\"**uno**\\ndos\"}," + button("b", "tres"),
                "\"order\":[\"t1\",\"b\"]"));
        JsonNode text = plan.blocks().stream().filter(b -> b.type().equals("TEXT")).findFirst().orElseThrow()
                .content();
        assertEquals("doc", text.path("type").asText());
        assertEquals(2, text.path("content").size());
        assertEquals("**uno**", text.path("content").get(0).path("content").get(0).path("text").asText());
    }

    @Test
    void groupTitle_becomesATextChild() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("classify"));
        long titles = plan.blocks().stream().filter(b -> b.parentId() != null).count();
        assertEquals(2, titles);
        plan.groups().values().forEach(rows -> assertEquals(1, rows.size()));
        assertEquals(plan.blocks().size() + 1, plan.blockCount());
    }

    // ---- US1: every kind --------------------------------------------------------------------------------

    @Test
    void everyExample_parsesCleanly() {
        for (String name : ActivityImportInstructions.EXAMPLES) {
            ActivityImport.Result r = parse(ActivityImportInstructions.example(name));
            assertTrue(r.ok(), () -> name + ": " + r.problems());
        }
    }

    @Test
    void question_storedShape_andDefaultRows() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("question"));
        assertEquals("ACTIVITY", plan.activityType());
        Map<UUID, UUID> real = realIds(plan);
        JsonNode c = plan.activityContent(real);
        assertEquals(4, c.path("answerIds").size());
        UUID secondButton = plan.blocks().get(1).id();
        assertEquals(real.get(secondButton).toString(), c.path("correctButtonId").asText());
        assertEquals(List.of(plan.activityId()), plan.rows().get(0));
        assertEquals(2, plan.rows().size());
        assertEquals(4, plan.rows().get(1).size());
    }

    @Test
    void fillAnswer_storedShape() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("fill-answer"));
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals("FILL_ANSWER", plan.activityType());
        assertEquals(2, c.path("answers").size());
        assertFalse(c.path("inputId").asText().isEmpty());
    }

    @Test
    void multiBlank_explicitRowsWithContextText() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("multi-blank"));
        assertEquals(3, plan.rows().size());
        assertEquals(3, plan.rows().get(1).size());
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals(2, c.path("blanks").size());
        assertEquals("vivo", c.path("blanks").get(0).path("acceptedAnswers").get(0).asText());
    }

    @Test
    void multiBlank_contextTextWithoutLayout_isRefused() {
        String json = ActivityImportInstructions.example("multi-blank").replaceAll("(?s),\\s*\"layout\".*\\}\\s*\\}\\s*$", "}");
        ActivityImport.Result r = parse(json);
        assertFalse(r.ok());
        assertTrue(has(r, "blocks[0]", "no forma parte"));
    }

    @Test
    void dragDrop_storedShape_andDefaultRows() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("drag-drop"));
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals("DRAG_DROP_LINKED", plan.activityType());
        assertEquals(3, c.path("itemIds").size());
        assertEquals(3, c.path("targets").size());
        assertEquals(1, c.path("targets").get(0).path("acceptedIds").size());
        // activity, the items, then one row per target
        assertEquals(5, plan.rows().size());
    }

    @Test
    void matching_storedShape_rightSideShuffledDeterministically() {
        String json = ActivityImportInstructions.example("matching");
        ActivityImport.Plan plan = ok(json);
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals(4, c.path("leftIds").size());
        assertEquals(5, c.path("rightIds").size());
        assertEquals(4, c.path("pairs").size());
        assertEquals(3, plan.rows().size());
        assertEquals(4, plan.rows().get(1).size());
        assertEquals(5, plan.rows().get(2).size());
        // Same text → same arrangement (the dry run and the import agree).
        ActivityImport.Plan again = ok(json);
        List<String> labels = labelsOf(plan, plan.rows().get(2));
        assertEquals(labels, labelsOf(again, again.rows().get(2)));
    }

    private static List<String> labelsOf(ActivityImport.Plan plan, List<UUID> ids) {
        Map<UUID, String> label = new HashMap<>();
        plan.blocks().forEach(b -> label.put(b.id(), b.content().path("label").asText()));
        return ids.stream().map(label::get).toList();
    }

    @Test
    void sort_storedShape() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("sort"));
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals(5, c.path("itemIds").size());
        assertEquals(2, plan.rows().size());
    }

    @Test
    void classify_storedShape_andGroupsHoldOnlyTheirTitle() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("classify"));
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals(2, c.path("categoryIds").size());
        assertEquals(6, c.path("items").size());
        // activity, the two category groups side by side, then the items
        assertEquals(3, plan.rows().size());
        assertEquals(2, plan.rows().get(1).size());
        for (List<List<UUID>> rows : plan.groups().values()) {
            assertEquals(1, rows.get(0).size());
        }
    }

    @Test
    void findErrors_storedShape() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("find-errors"));
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals(4, c.path("items").size());
        assertTrue(c.path("items").get(1).path("wrong").asBoolean());
        assertEquals("tengo", c.path("items").get(1).path("correction").asText());
    }

    // ---- CHAT (spec 098) -----------------------------------------------------------------------------

    private static String chat(String messages) {
        return "{\"version\":1,\"kind\":\"CHAT\",\"contact\":\"Lucía\",\"messages\":[" + messages + "]}";
    }

    private static final String ASKS = "{\"text\":\"¿Qué tal?\",\"options\":[\"Bien\",\"Ana\",\"Azul\"],\"correct\":\"Ana\"}";

    @Test
    void chat_storedShape_withoutBlocks() {
        ActivityImport.Plan plan = ok(chat(ASKS + ",{\"text\":\"¿Y tú?\",\"accepted\":[\"Bien\"]},{\"text\":\"Adiós\"}"));
        assertEquals("CHAT", plan.activityType());
        assertEquals(1, plan.blockCount());
        assertEquals(List.of(List.of(plan.activityId())), plan.rows());
        JsonNode m = plan.activityContent(realIds(plan)).path("messages");
        assertEquals(1, m.get(0).path("reply").path("correct").asInt());
        assertEquals("Bien", m.get(1).path("reply").path("answers").get(0).asText());
        assertTrue(m.get(2).path("reply").isNull());
        ok(chat(ASKS).replace("\"version\":1,", "\"version\":1,\"blocks\":[],"));
    }

    @Test
    void chat_problemsNameTheirMessage() {
        assertTrue(has(parse(chat(ASKS + "," + ASKS.replace("\"correct\":\"Ana\"", "\"correct\":\"Eva\""))),
                "messages[1].correct", "«Eva»"));
        assertTrue(has(parse(chat(ASKS.replace(",\"correct\":\"Ana\"", ""))), "messages[0].correct", "Falta"));
        assertTrue(has(parse(chat(ASKS.replace("\"Bien\",", ""))), "messages[0]", "exactamente 3"));
        assertTrue(has(parse(chat(ASKS.replace("\"Bien\"", "\"Azul\""))), "messages[0]", "distintas"));
        assertTrue(has(parse(chat(ASKS.replace("\"Bien\"", "\"\""))), "messages[0].options[0]", "vacía"));
        assertTrue(has(parse(chat(ASKS.replace("¿Qué tal?", " "))), "messages[0].text", "Falta"));
        assertTrue(has(parse(chat("{\"text\":\"a\",\"accepted\":[]}")), "messages[0].accepted", "al menos una"));
        assertTrue(has(parse(chat("{\"text\":\"a\",\"accepted\":[\"b\"],\"options\":[]}")), "messages[0]", "no las dos"));
        assertTrue(has(parse(chat("{\"audio\":\"clip\",\"accepted\":[\"b\"]}")), "messages[0]", "no admite audio"));
        assertTrue(has(parse(chat("{\"text\":\"Hola\"}")), "messages", "Al menos un mensaje"));
        assertTrue(has(parse(chat(ASKS).replace("\"contact\":\"Lucía\",", "")), "contact", "Falta"));
        assertTrue(has(parse(chat(String.join(",", java.util.Collections.nCopies(11, ASKS)))), "activity", "10 mensajes"));
        assertTrue(has(parse("{\"version\":1,\"kind\":\"CHAT\",\"contact\":\"L\"}"), "messages", "Falta"));
    }

    @Test
    void chat_takesNoBlocks_andTheOtherKindsStillNeedThem() {
        assertTrue(has(parse(doc("CHAT", button("a", "Sí"), "\"contact\":\"L\",\"messages\":[" + ASKS + "]")),
                "blocks[0]", "no forma parte"));
        assertTrue(has(parse("{\"version\":1,\"kind\":\"SORT\",\"order\":[]}"), "blocks", "Falta"));
    }

    // ---- SCENE (spec 099) ----------------------------------------------------------------------------

    private static String scene(String messages) {
        return chat(messages).replace("\"CHAT\"", "\"SCENE\"").replace("\"contact\":\"Lucía\"", "\"character\":\"Martin\"");
    }

    @Test
    void scene_storedShape_withoutBlocks() {
        ActivityImport.Plan plan = ok(scene("{\"text\":\"Hola\"}," + ASKS));
        assertEquals("SCENE", plan.activityType());
        assertEquals(1, plan.blockCount());
        assertEquals(List.of(List.of(plan.activityId())), plan.rows());
        JsonNode c = plan.activityContent(realIds(plan));
        assertEquals("Martin", c.path("character").asText());
        assertEquals(1, c.path("messages").get(1).path("reply").path("correct").asInt());
    }

    @Test
    void scene_problems() {
        assertTrue(has(parse(scene(ASKS).replace("Martin", "Lucía")), "character", "Paula, Martin o Chica"));
        assertTrue(has(parse(scene(ASKS).replace("\"character\":\"Martin\",", "")), "character", "Paula, Martin o Chica"));
        assertTrue(has(parse(scene("{\"audio\":\"clip\",\"accepted\":[\"b\"]}")), "messages[0]", "no admite audio"));
        assertTrue(has(parse(scene("{\"text\":\"Hola\"}")), "messages", "Al menos un mensaje"));
        assertTrue(has(parse(scene(ASKS.replace("\"correct\":\"Ana\"", "\"correct\":\"Eva\""))), "messages[0].correct", "«Eva»"));
    }

    @Test
    void activityContentNeverKeepsProvisionalIds() {
        ActivityImport.Plan plan = ok(ActivityImportInstructions.example("matching"));
        Map<UUID, UUID> real = realIds(plan);
        String content = plan.activityContent(real).toString();
        for (UUID provisional : real.keySet()) {
            assertFalse(content.contains(provisional.toString()));
        }
    }

    // ---- US2: every problem, with its location -----------------------------------------------------------

    @Test
    void threeMistakes_threeProblemsWithPaths() {
        ActivityImport.Result r = parse(doc("QUESTION",
                button("a", "x".repeat(41)) + "," + button("b", "No"),
                "\"answers\":[\"a\",\"b\",\"zz\"]"));
        assertTrue(has(r, "blocks[0]", "40"));
        assertTrue(has(r, "answers[2]", "«zz» no es un bloque"));
        assertTrue(has(r, "correct", "Falta"));
        assertNull(r.plan());
    }

    @Test
    void realBlockIdIsJustAnUnknownName() {
        String existing = UUID.randomUUID().toString();
        ActivityImport.Result r = parse(doc("QUESTION", button("a", "Sí") + "," + button("b", "No"),
                "\"answers\":[\"a\",\"" + existing + "\"],\"correct\":\"a\""));
        assertTrue(has(r, "answers[1]", "no es un bloque del documento"));
    }

    @Test
    void unusedBlocks() {
        String extraButton = doc("QUESTION", button("a", "Sí") + "," + button("b", "No") + "," + button("c", "Quizá"),
                "\"answers\":[\"a\",\"b\"],\"correct\":\"a\"");
        assertTrue(has(parse(extraButton), "blocks[2]", "no forma parte"));
        String extraGroup = doc("QUESTION", button("a", "Sí") + "," + button("b", "No")
                        + ",{\"id\":\"g\",\"type\":\"GROUP\"}",
                "\"answers\":[\"a\",\"b\"],\"correct\":\"a\"");
        assertTrue(has(parse(extraGroup), "blocks[2]", "categorías"));
        String textWithRows = doc("QUESTION", button("a", "Sí") + "," + button("b", "No")
                        + ",{\"id\":\"t\",\"type\":\"TEXT\",\"text\":\"Hola\"}",
                "\"answers\":[\"a\",\"b\"],\"correct\":\"a\",\"layout\":{\"rows\":[[\"activity\"],[\"t\"],[\"a\",\"b\"]]}}");
        ok(textWithRows.substring(0, textWithRows.length() - 1));
    }

    @Test
    void blockUsedTwice() {
        ActivityImport.Result r = parse(doc("MATCHING", button("a", "uno") + "," + button("b", "dos")
                        + "," + button("c", "tres"),
                "\"left\":[\"a\",\"b\"],\"right\":[\"a\",\"c\"],\"pairs\":[[\"a\",\"c\"]]"));
        assertTrue(has(r, "right[0]", "ya se usa"));
    }

    @Test
    void notPlayable_isAProblemAtActivity() {
        assertTrue(has(parse(doc("QUESTION", button("a", "Sí"), "\"answers\":[\"a\"],\"correct\":\"a\"")),
                "activity", "al menos"));
        assertTrue(has(parse(doc("FIND_ERRORS", button("a", "uno") + "," + button("b", "dos"),
                "\"items\":[{\"block\":\"a\",\"wrong\":false},{\"block\":\"b\",\"wrong\":false}]")),
                "activity", "error"));
        assertTrue(has(parse(doc("MATCHING", button("a", "uno") + "," + button("b", "dos") + ","
                        + button("c", "tres") + "," + button("d", "cuatro"),
                "\"left\":[\"a\",\"b\"],\"right\":[\"c\",\"d\"],\"pairs\":[[\"a\",\"c\"]]")),
                "activity", "emparejado"));
        assertTrue(has(parse(doc("CLASSIFY", "{\"id\":\"g1\",\"type\":\"GROUP\",\"title\":\"A\"},"
                        + "{\"id\":\"g2\",\"type\":\"GROUP\",\"title\":\"B\"}," + button("a", "uno") + ","
                        + button("b", "dos"),
                "\"categories\":[\"g1\",\"g2\"],\"items\":[{\"block\":\"a\",\"category\":\"g1\"},"
                        + "{\"block\":\"b\",\"category\":\"g1\"}]")),
                "activity", "Cada categoría"));
    }

    @Test
    void dragDrop_twoTargetsWithTheSameOnlyItem() {
        ActivityImport.Result r = parse(doc("DRAG_DROP", button("a", "uno") + "," + button("b", "dos")
                        + ",{\"id\":\"t1\",\"type\":\"TEXT_INPUT\"},{\"id\":\"t2\",\"type\":\"TEXT_INPUT\"}",
                "\"items\":[\"a\",\"b\"],\"targets\":[{\"input\":\"t1\",\"accepts\":[\"a\"]},"
                        + "{\"input\":\"t2\",\"accepts\":[\"a\"]}]"));
        assertTrue(has(r, "targets[1].accepts", "no se podría resolver"));
    }

    @Test
    void explicitLayoutMistakes() {
        String base = doc("QUESTION", button("a", "Sí") + "," + button("b", "No"),
                "\"answers\":[\"a\",\"b\"],\"correct\":\"a\",\"layout\":{\"rows\":ROWS}");
        assertTrue(has(parse(base.replace("ROWS", "[[\"activity\"],[\"a\"]]")), "layout.rows", "«b»"));
        assertTrue(has(parse(base.replace("ROWS", "[[\"activity\",\"a\",\"a\",\"b\"]]")), "layout.rows[0][2]", "dos veces"));
        assertTrue(has(parse(base.replace("ROWS", "[[\"activity\",\"a\",\"b\",\"q\"]]")), "layout.rows[0][3]", "«q»"));
        assertTrue(has(parse(base.replace("ROWS", "[[\"a\",\"b\"]]")), "layout.rows", "activity"));
    }

    @Test
    void problemsAreCappedAt50() {
        StringBuilder answers = new StringBuilder();
        for (int i = 0; i < 80; i++) {
            answers.append(i == 0 ? "" : ",").append("\"missing").append(i).append("\"");
        }
        ActivityImport.Result r = parse(doc("QUESTION", button("a", "Sí"),
                "\"answers\":[" + answers + "],\"correct\":\"a\""));
        assertEquals(ActivityImport.MAX_PROBLEMS, r.problems().size());
    }

    @Test
    void everyProblemHasAPathAndAMessage() {
        ActivityImport.Result r = parse(doc("SORT", "{\"id\":\"x\"}", "\"order\":7"));
        assertFalse(r.problems().isEmpty());
        Set<String> seen = new HashSet<>(paths(r));
        assertFalse(seen.contains(null));
        r.problems().forEach(p -> assertFalse(p.message().isBlank()));
    }

    // ---- US4: instructions -------------------------------------------------------------------------------

    @Test
    void instructions_haveNoPlaceholderLeft_andStateTheLimits() {
        String text = new ActivityImportInstructions().text();
        assertFalse(text.contains("{{"));
        assertTrue(text.contains("kuky-activity"));
        assertTrue(text.contains("de 2 a 4 BUTTON"));
        assertTrue(text.contains("de 2 a 20 objetos"));
        for (String name : ActivityImportInstructions.EXAMPLES) {
            assertTrue(text.contains("### " + name));
        }
    }

    @Test
    void exampleDocumentsAreValidJson() throws Exception {
        for (String name : ActivityImportInstructions.EXAMPLES) {
            assertTrue(M.readTree(ActivityImportInstructions.example(name)).isObject());
        }
    }
}

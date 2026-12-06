package com.kuky.backend.lessons;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class FillAnswerBlockIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private RequestPostProcessor student;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        student = authentication(new UsernamePasswordAuthenticationToken(
                "s@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))));
        clean();
    }

    @AfterEach
    void cleanUp() {
        clean();
    }

    private void clean() {
        jdbc.update("DELETE FROM lessons"); // cascades to lesson_pages and lesson_page_blocks
        jdbc.update("DELETE FROM units");
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private static String content(String prompt, String answersJson, String explanation) {
        return "{\"prompt\":\"" + prompt + "\",\"answers\":" + answersJson + ",\"explanation\":\""
                + explanation + "\"}";
    }

    private static String fillBody(String prompt, String answersJson, String explanation) {
        return "{\"type\":\"FILL_ANSWER\",\"content\":" + content(prompt, answersJson, explanation) + "}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private String[] firstPage() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción")));
        String page = id(create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", "")));
        return new String[] {lesson, page};
    }

    private String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private int blockRows(String page) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid", Integer.class, page);
        return n == null ? 0 : n;
    }

    /** A text box plus a fill-in activity linked to it (accepted answers as given). */
    private String fillLinked(String page, String prompt, String answersJson, String explanation) throws Exception {
        String input = id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        return id(create(blocksUrl(page), "{\"type\":\"FILL_ANSWER\",\"content\":{\"prompt\":\"" + prompt
                + "\",\"inputId\":\"" + input + "\",\"answers\":" + answersJson + ",\"explanation\":\""
                + explanation + "\"}}"));
    }

    /** A playable activity "Yo ___ estudiante" accepting soy / fui, explanation "Verbo ser." */
    private String playable(String page) throws Exception {
        return fillLinked(page, "Yo ___ estudiante", "[\"soy\",\"fui\"]", "Verbo ser.");
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_withNoAnswersYet_isAnAllowedDraft() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(fillBody("Completa: ___", "[]", "")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("FILL_ANSWER"))
                .andExpect(jsonPath("$.content.answers.length()").value(0))
                .andExpect(jsonPath("$.children").doesNotExist());
    }

    @Test
    void update_savesNormalisedAnswers_andRefusesInvalidContent() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), fillBody("Completa: ___", "[]", "")));
        String one = "/api/v1/admin/lesson-page-blocks/" + block;
        mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content("Yo ___", "[\"soy\",\" SOY \",\"fui\"]", "ok") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.answers.length()").value(2))
                .andExpect(jsonPath("$.content.answers[0]").value("soy"));
        for (String bad : new String[] {
                content("P", "[]", ""),
                content("P", "[\"a\",\"b\",\"c\",\"d\",\"e\",\"f\"]", ""),
                content("P", "[\"" + "x".repeat(101) + "\"]", ""),
                content("P", "[\"a\"]", "x".repeat(301))}) {
            mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + bad + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].content.prompt").value("Yo ___"))
                .andExpect(jsonPath("$[0].content.answers.length()").value(2));
    }

    @Test
    void fillAnswer_cannotBeCreatedInsideAGroup_orReceiveChildren() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FILL_ANSWER\",\"parentId\":\"" + group + "\",\"content\":"
                                + content("P", "[\"a\"]", "") + "}"))
                .andExpect(status().isUnprocessableEntity());
        String fill = playable(page);
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"parentId\":\"" + fill
                                + "\",\"content\":{\"label\":\"x\"}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void layout_refusesAFillAnswerInsideAGroup() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String fill = playable(page);
        String input = jdbc.queryForObject("SELECT id::text FROM lesson_page_blocks WHERE type = 'TEXT_INPUT' AND lesson_page_id = ?::uuid", String.class, page);
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page + "/blocks/layout").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + group + "\"],[\"" + input + "\"]],\"groups\":{\"" + group + "\":[[\"" + fill + "\"]]}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page + "/blocks/layout").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + fill + "\",\"" + group + "\",\"" + input + "\"]],\"groups\":{}}"))
                .andExpect(status().isOk());
    }

    @Test
    void delete_removesTheBlock() throws Exception {
        String page = firstPage()[1];
        String fill = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + fill).with(admin)).andExpect(status().isNoContent());
        assertEquals(1, blockRows(page)); // the linked text box stays
    }

    @Test
    void writes_areTeacherOnly() throws Exception {
        String page = firstPage()[1];
        String fill = playable(page);
        String one = "/api/v1/admin/lesson-page-blocks/" + fill;
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content(fillBody("P", "[\"a\"]", ""))).andExpect(status().isForbidden());
        mvc.perform(put(one).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content("P", "[\"a\"]", "") + "}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON)
                        .content(fillBody("P", "[\"a\"]", ""))).andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
    }

    // ---- US2: public view, check, reveal -------------------------------------------------

    @Test
    void publicLesson_hasOnlyThePrompt_andHidesIncompleteBlocks_signedOut() throws Exception {
        String[] lp = firstPage();
        playable(lp[1]);
        create(blocksUrl(lp[1]), fillBody("Borrador ___", "[]", ""));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("TEXT_INPUT"))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityRole").value("INPUT"))
                .andExpect(jsonPath("$.pages[0].blocks[1].type").value("FILL_ANSWER"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.prompt").value("Yo ___ estudiante"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.answers").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[1].content.explanation").doesNotExist());
    }

    @Test
    void check_rightAnswer_ignoresCaseAndSpaces_andReturnsTheExplanation() throws Exception {
        String fill = playable(firstPage()[1]);
        for (String typed : new String[] {"soy", "Soy", "  SOY ", "fui"}) {
            assertEquals("{\"correct\":true,\"explanation\":\"Verbo ser.\"}",
                    check(fill, "{\"answer\":\"" + typed + "\"}"));
        }
    }

    @Test
    void check_wrongAnswer_revealsNothingElse() throws Exception {
        String fill = playable(firstPage()[1]);
        for (String typed : new String[] {"estoy", "soy.", "so y", "", "   ", "x".repeat(600)}) {
            assertEquals("{\"correct\":false}", check(fill, "{\"answer\":\"" + typed + "\"}"));
        }
    }

    @Test
    void check_accentsMustMatch() throws Exception {
        String page = firstPage()[1];
        String fill = fillLinked(page, "¿Dónde ___ Ana?", "[\"está\"]", "");
        assertEquals("{\"correct\":true}", check(fill, "{\"answer\":\"ESTÁ\"}"));
        assertEquals("{\"correct\":false}", check(fill, "{\"answer\":\"esta\"}"));
    }

    @Test
    void check_missingAnswer_is422() throws Exception {
        String fill = playable(firstPage()[1]);
        for (String json : new String[] {"{}", "{\"answer\":null}"}) {
            publishAll();
            mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isUnprocessableEntity());
        }
    }

    @Test
    void checkAndReveal_unknownOrIncomplete_are404() throws Exception {
        String page = firstPage()[1];
        String draft = id(create(blocksUrl(page), fillBody("Borrador ___", "[]", "")));
        String text = id(create(blocksUrl(page),
                "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
                        + "\"content\":[{\"type\":\"text\",\"text\":\"hola\"}]}]}}"));
        for (String id : new String[] {draft, text, java.util.UUID.randomUUID().toString()}) {
            publishAll();
            mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"soy\"}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
            publishAll();
            mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/reveal"))
                    .andExpect(status().isNotFound());
        }
    }

    @Test
    void reveal_returnsFirstAnswerAndExplanation_signedOut() throws Exception {
        String fill = playable(firstPage()[1]);
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/reveal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.answer").value("soy"))
                .andExpect(jsonPath("$.explanation").value("Verbo ser."));
    }

    @Test
    void reveal_omitsAnEmptyExplanation() throws Exception {
        String fill = fillLinked(firstPage()[1], "P ___", "[\"a\"]", "");
        publishAll();
        assertEquals("{\"answer\":\"a\"}",
                mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/reveal"))
                        .andReturn().getResponse().getContentAsString());
    }

    @Test
    void checkAndReveal_writeNothing() throws Exception {
        String page = firstPage()[1];
        String fill = playable(page);
        Integer before = jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class);
        check(fill, "{\"answer\":\"soy\"}");
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/reveal"));
        assertEquals(before, jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class));
        assertTrue(blockRows(page) == 2);
        assertFalse(check(fill, "{\"answer\":\"no\"}").contains("soy"));
    }

    // ---- Spec 076: the answer box is a linked TEXT_INPUT block ----------------------------

    private String adminPut(String block, String content) throws Exception {
        return mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content + "}"))
                .andReturn().getResponse().getContentAsString();
    }

    @Test
    void emptyPromptIsAllowed_andAnUnlinkedActivityIsHiddenFromVisitors() throws Exception {
        String[] lp = firstPage();
        String input = id(create(blocksUrl(lp[1]), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        String fill = id(create(blocksUrl(lp[1]), fillBody("", "[\"a\"]", "")));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].id").value(input))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"a\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void linking_requiresATextInputOfThePage_notUsedByAnotherActivity() throws Exception {
        String page = firstPage()[1];
        String button = id(create(blocksUrl(page),
                "{\"type\":\"BUTTON\",\"content\":{\"label\":\"x\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
        String fill = id(create(blocksUrl(page), fillBody("P", "[\"a\"]", "")));
        String withButton = "{\"prompt\":\"P\",\"inputId\":\"" + button + "\",\"answers\":[\"a\"],\"explanation\":\"\"}";
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + fill).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + withButton + "}"))
                .andExpect(status().isUnprocessableEntity());
        String other = playable(page);
        String taken = jdbc.queryForObject("SELECT content->>'inputId' FROM lesson_page_blocks WHERE id = ?::uuid",
                String.class, other);
        String withTaken = "{\"prompt\":\"P\",\"inputId\":\"" + taken + "\",\"answers\":[\"a\"],\"explanation\":\"\"}";
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + fill).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + withTaken + "}"))
                .andExpect(status().isUnprocessableEntity());
        String unknown = "{\"prompt\":\"P\",\"inputId\":\"" + java.util.UUID.randomUUID()
                + "\",\"answers\":[\"a\"],\"explanation\":\"\"}";
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + fill).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + unknown + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deletingTheLinkedInput_unlinksTheActivity_andMakesItNonPlayable() throws Exception {
        String page = firstPage()[1];
        String fill = playable(page);
        String input = jdbc.queryForObject("SELECT content->>'inputId' FROM lesson_page_blocks WHERE id = ?::uuid",
                String.class, fill);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + input).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].id").value(fill))
                .andExpect(jsonPath("$[0].content.inputId").value((Object) null));
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + fill + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"answer\":\"soy\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void adminResponse_tagsTheLinkedInputWithItsActivity() throws Exception {
        String page = firstPage()[1];
        String fill = playable(page);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].type").value("TEXT_INPUT"))
                .andExpect(jsonPath("$[0].activityId").value(fill))
                .andExpect(jsonPath("$[0].activityRole").value("INPUT"));
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

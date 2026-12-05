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
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TrueFalseBlockIntegrationTest extends AbstractIntegrationTest {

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

    /** {@code correct} is the raw JSON literal: true, false or null. */
    private static String content(String prompt, String correct, String explanation) {
        return "{\"prompt\":\"" + prompt + "\",\"correct\":" + correct + ",\"explanation\":\""
                + explanation + "\"}";
    }

    private static String tfBody(String prompt, String correct, String explanation) {
        return "{\"type\":\"TRUE_FALSE\",\"content\":" + content(prompt, correct, explanation) + "}";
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

    /** A playable statement whose correct value is true, explanation "Desde 1561." */
    private String playable(String page) throws Exception {
        return id(create(blocksUrl(page), tfBody("Madrid es la capital", "true", "Desde 1561.")));
    }

    private String check(String block, String json) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_asADraftWithoutACorrectValue_isAllowed() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(tfBody("Afirmación", "null", "")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("TRUE_FALSE"))
                .andExpect(jsonPath("$.content.correct").value((Object) null))
                .andExpect(jsonPath("$.children").doesNotExist());
    }

    @Test
    void update_savesTheCorrectValue_andRefusesInvalidContent() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), tfBody("Afirmación", "null", "")));
        String one = "/api/v1/admin/lesson-page-blocks/" + block;
        mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content("Madrid es la capital", "false", "ok") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.correct").value(false));
        for (String bad : new String[] {
                content("", "true", ""), content("P", "null", ""),
                content("P", "\"true\"", ""), content("x".repeat(301), "true", ""),
                content("P", "true", "x".repeat(301))}) {
            mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + bad + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].content.prompt").value("Madrid es la capital"))
                .andExpect(jsonPath("$[0].content.correct").value(false));
    }

    @Test
    void trueFalse_cannotBeCreatedInsideAGroup_orReceiveChildren() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TRUE_FALSE\",\"parentId\":\"" + group + "\",\"content\":"
                                + content("P", "true", "") + "}"))
                .andExpect(status().isUnprocessableEntity());
        String tf = playable(page);
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"parentId\":\"" + tf
                                + "\",\"content\":{\"label\":\"x\"}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void layout_refusesATrueFalseInsideAGroup() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String tf = playable(page);
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page + "/blocks/layout").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + group + "\"]],\"groups\":{\"" + group + "\":[[\"" + tf + "\"]]}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page + "/blocks/layout").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + tf + "\",\"" + group + "\"]],\"groups\":{}}"))
                .andExpect(status().isOk());
    }

    @Test
    void pageBlockLimit_appliesToTrueFalse() throws Exception {
        String page = firstPage()[1];
        for (int i = 0; i < 100; i++) {
            create(blocksUrl(page), tfBody("P" + i, "true", ""));
        }
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(tfBody("Una más", "true", "")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
    }

    @Test
    void delete_removesTheBlock() throws Exception {
        String page = firstPage()[1];
        String tf = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + tf).with(admin)).andExpect(status().isNoContent());
        assertEquals(0, blockRows(page));
    }

    @Test
    void writes_areTeacherOnly() throws Exception {
        String page = firstPage()[1];
        String tf = playable(page);
        String one = "/api/v1/admin/lesson-page-blocks/" + tf;
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content(tfBody("P", "true", ""))).andExpect(status().isForbidden());
        mvc.perform(put(one).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content("P", "true", "") + "}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON)
                        .content(tfBody("P", "true", ""))).andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
    }

    // ---- US2: public view and check ------------------------------------------------------

    @Test
    void publicLesson_hasOnlyThePrompt_andHidesDrafts_signedOut() throws Exception {
        String[] lp = firstPage();
        playable(lp[1]);
        create(blocksUrl(lp[1]), tfBody("Borrador", "null", ""));
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("TRUE_FALSE"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.prompt").value("Madrid es la capital"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.correct").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[0].content.explanation").doesNotExist());
    }

    @Test
    void check_rightChoice_returnsTheExplanation() throws Exception {
        String tf = playable(firstPage()[1]);
        assertEquals("{\"correct\":true,\"explanation\":\"Desde 1561.\"}", check(tf, "{\"choice\":true}"));
    }

    @Test
    void check_wrongChoice_revealsNothingElse() throws Exception {
        String tf = playable(firstPage()[1]);
        assertEquals("{\"correct\":false}", check(tf, "{\"choice\":false}"));
    }

    @Test
    void check_aFalseStatement_isRightOnFalse() throws Exception {
        String tf = id(create(blocksUrl(firstPage()[1]), tfBody("Lisboa es de España", "false", "")));
        assertEquals("{\"correct\":true}", check(tf, "{\"choice\":false}"));
        assertEquals("{\"correct\":false}", check(tf, "{\"choice\":true}"));
    }

    @Test
    void check_missingChoice_is422() throws Exception {
        String tf = playable(firstPage()[1]);
        for (String json : new String[] {"{}", "{\"choice\":null}"}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + tf + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isUnprocessableEntity());
        }
    }

    @Test
    void check_unknownOrDraft_is404() throws Exception {
        String page = firstPage()[1];
        String draft = id(create(blocksUrl(page), tfBody("Borrador", "null", "")));
        for (String id : new String[] {draft, java.util.UUID.randomUUID().toString()}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"choice\":true}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
        }
    }

    @Test
    void otherActivityChecks_stillWork() throws Exception {
        String page = firstPage()[1];
        String fill = id(create(blocksUrl(page),
                "{\"type\":\"FILL_ANSWER\",\"content\":{\"prompt\":\"Yo ___\",\"answers\":[\"soy\"],"
                        + "\"explanation\":\"\"}}"));
        assertEquals("{\"correct\":true}", check(fill, "{\"answer\":\"Soy\"}"));
    }

    @Test
    void check_writesNothing() throws Exception {
        String page = firstPage()[1];
        String tf = playable(page);
        Integer before = jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class);
        check(tf, "{\"choice\":true}");
        assertEquals(before, jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class));
        assertEquals(1, blockRows(page));
        assertFalse(check(tf, "{\"choice\":false}").contains("1561"));
    }
}

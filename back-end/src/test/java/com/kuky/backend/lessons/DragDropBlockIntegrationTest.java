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

class DragDropBlockIntegrationTest extends AbstractIntegrationTest {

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


    private static final String BANK = "[{\"id\":\"c1\",\"label\":\"soy\"},{\"id\":\"c2\",\"label\":\"es\"},"
            + "{\"id\":\"c3\",\"label\":\"eres\"}]";
    private static final String TWO = "[{\"correctBankIds\":[\"c1\"]},{\"correctBankIds\":[\"c2\"]}]";
    private static final String TEXT = "Yo ___ estudiante y ella ___ profesora";

    private static String content(String prompt, String bank, String blanks, String explanation) {
        return "{\"prompt\":\"" + prompt + "\",\"bank\":" + bank + ",\"blanks\":" + blanks
                + ",\"explanation\":\"" + explanation + "\"}";
    }

    private static String ddBody(String content) {
        return "{\"type\":\"DRAG_DROP\",\"content\":" + content + "}";
    }

    private static String draft() {
        return content("Completa la frase: ___", "[]", "[{\"correctBankIds\":[]}]", "");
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

    private String playable(String page) throws Exception {
        return id(create(blocksUrl(page), ddBody(content(TEXT, BANK, TWO, "Ser."))));
    }

    private String check(String block, String json) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_asADraft_isAllowed() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(ddBody(draft())))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("DRAG_DROP"))
                .andExpect(jsonPath("$.content.bank.length()").value(0))
                .andExpect(jsonPath("$.content.blanks[0].correctBankIds.length()").value(0))
                .andExpect(jsonPath("$.children").doesNotExist());
    }

    @Test
    void update_savesACompleteActivity_andRefusesIncompleteOnes() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), ddBody(draft())));
        String one = "/api/v1/admin/lesson-page-blocks/" + block;
        mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(TEXT, BANK, TWO, "Ser.") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.blanks[1].correctBankIds[0]").value("c2"));
        String elevenBlanks = "x ___ ".repeat(11);
        String elevenAccepted = "[" + "{\"correctBankIds\":[\"c1\"]},".repeat(10) + "{\"correctBankIds\":[\"c1\"]}]";
        for (String bad : new String[] {
                content(TEXT, BANK, "[{\"correctBankIds\":[\"c1\"]},{\"correctBankIds\":[]}]", ""),
                content(TEXT, BANK, "[{\"correctBankIds\":[\"c1\"]}]", ""),
                content(TEXT, "[]", TWO, ""),
                content(TEXT, BANK, "[{\"correctBankIds\":[\"c1\"]},{\"correctBankIds\":[\"zz\"]}]", ""),
                content("sin huecos", BANK, "[]", ""),
                content(elevenBlanks, BANK, elevenAccepted, ""),
                content(TEXT, BANK, TWO, "x".repeat(301)),
                content("", BANK, TWO, "")}) {
            mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + bad + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].content.prompt").value(TEXT))
                .andExpect(jsonPath("$[0].content.explanation").value("Ser."));
    }

    @Test
    void images_areRefused() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"DRAG_DROP\",\"imageId\":\"" + java.util.UUID.randomUUID()
                                + "\",\"content\":" + draft() + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void dragDrop_cannotBeCreatedInsideAGroup_orReceiveChildren() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"DRAG_DROP\",\"parentId\":\"" + group + "\",\"content\":"
                                + draft() + "}"))
                .andExpect(status().isUnprocessableEntity());
        String dd = playable(page);
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"parentId\":\"" + dd
                                + "\",\"content\":{\"label\":\"x\"}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void layout_refusesADragDropInsideAGroup_andAcceptsItBesideOthers() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String dd = playable(page);
        String layout = "/api/v1/admin/lesson-pages/" + page + "/blocks/layout";
        mvc.perform(put(layout).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + group + "\"]],\"groups\":{\"" + group + "\":[[\"" + dd + "\"]]}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put(layout).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + dd + "\",\"" + group + "\"]],\"groups\":{}}"))
                .andExpect(status().isOk());
    }

    @Test
    void pageBlockLimit_appliesToDragDrop() throws Exception {
        String page = firstPage()[1];
        for (int i = 0; i < 100; i++) {
            create(blocksUrl(page), ddBody(draft()));
        }
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(ddBody(draft())))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
    }

    @Test
    void delete_removesTheBlock() throws Exception {
        String page = firstPage()[1];
        String dd = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + dd).with(admin)).andExpect(status().isNoContent());
        assertEquals(0, blockRows(page));
    }

    @Test
    void writes_areTeacherOnly() throws Exception {
        String page = firstPage()[1];
        String dd = playable(page);
        String one = "/api/v1/admin/lesson-page-blocks/" + dd;
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content(ddBody(draft()))).andExpect(status().isForbidden());
        mvc.perform(put(one).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(TEXT, BANK, TWO, "") + "}"))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON)
                        .content(ddBody(draft()))).andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
    }

    // ---- US2: public view and check ------------------------------------------------------

    @Test
    void publicLesson_hasPromptAndChipsOnly_andHidesDrafts_signedOut() throws Exception {
        String[] lp = firstPage();
        playable(lp[1]);
        create(blocksUrl(lp[1]), ddBody(draft()));
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("DRAG_DROP"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.prompt").value(TEXT))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.bank.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.bank[0].id").value("c1"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.bank[0].label").value("soy"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.bankReusable").value(false))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.blanks").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[0].content.explanation").doesNotExist());
    }

    @Test
    void check_rightPlacements_returnTheExplanation() throws Exception {
        String dd = playable(firstPage()[1]);
        assertEquals("{\"correct\":true,\"explanation\":\"Ser.\"}", check(dd, "{\"placements\":[\"c1\",\"c2\"]}"));
    }

    @Test
    void check_wrongEmptyOrUnknownPlacements_revealNothing() throws Exception {
        String dd = playable(firstPage()[1]);
        for (String json : new String[] {"{\"placements\":[\"c2\",\"c1\"]}", "{\"placements\":[\"c1\",\"c3\"]}",
                "{\"placements\":[\"c1\",null]}", "{\"placements\":[\"c1\",\"nope\"]}"}) {
            assertEquals("{\"correct\":false}", check(dd, json));
        }
    }

    @Test
    void check_aReusableBank_acceptsTheSameChipTwice() throws Exception {
        String page = firstPage()[1];
        String dd = id(create(blocksUrl(page), ddBody(content("a ___ y ___",
                "[{\"id\":\"c1\",\"label\":\"el\"}]",
                "[{\"correctBankIds\":[\"c1\"]},{\"correctBankIds\":[\"c1\"]}]", ""))));
        assertEquals("{\"correct\":true}", check(dd, "{\"placements\":[\"c1\",\"c1\"]}"));
    }

    @Test
    void check_missingOrWrongLengthPlacements_is422() throws Exception {
        String dd = playable(firstPage()[1]);
        for (String json : new String[] {"{}", "{\"placements\":null}", "{\"placements\":[]}",
                "{\"placements\":[\"c1\"]}", "{\"placements\":[\"c1\",\"c2\",\"c3\"]}"}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + dd + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isUnprocessableEntity());
        }
    }

    @Test
    void check_unknownOrDraft_is404_andThereIsNoReveal() throws Exception {
        String page = firstPage()[1];
        String draft = id(create(blocksUrl(page), ddBody(draft())));
        String dd = playable(page);
        for (String id : new String[] {draft, java.util.UUID.randomUUID().toString()}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"placements\":[\"c1\"]}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
        }
        mvc.perform(post("/api/v1/lesson-page-blocks/" + dd + "/reveal")).andExpect(status().isNotFound());
    }

    @Test
    void otherActivityChecks_stillWork() throws Exception {
        String page = firstPage()[1];
        String fill = id(create(blocksUrl(page),
                "{\"type\":\"FILL_ANSWER\",\"content\":{\"prompt\":\"Yo ___\",\"answers\":[\"soy\"],"
                        + "\"explanation\":\"\"}}"));
        assertEquals("{\"correct\":true}", check(fill, "{\"answer\":\"Soy\"}"));
        String tf = id(create(blocksUrl(page),
                "{\"type\":\"TRUE_FALSE\",\"content\":{\"prompt\":\"P\",\"correct\":true,\"explanation\":\"\"}}"));
        assertEquals("{\"correct\":true}", check(tf, "{\"choice\":true}"));
    }

    @Test
    void check_writesNothing_andLeaksNothingOnAWrongAnswer() throws Exception {
        String page = firstPage()[1];
        String dd = playable(page);
        Integer before = jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class);
        check(dd, "{\"placements\":[\"c1\",\"c2\"]}");
        assertEquals(before, jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class));
        assertFalse(check(dd, "{\"placements\":[\"c2\",\"c1\"]}").contains("Ser."));
    }
}

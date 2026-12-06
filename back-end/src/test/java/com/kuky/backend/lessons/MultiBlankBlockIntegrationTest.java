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

class MultiBlankBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static final String DRAFT = "{\"prompt\":\"\",\"blanks\":[],\"explanation\":\"\"}";

    private static String blank(String input, String answersJson) {
        return "{\"inputId\":\"" + input + "\",\"acceptedAnswers\":" + answersJson + "}";
    }

    private static String content(String blanksJson) {
        return "{\"prompt\":\"Completa\",\"blanks\":[" + blanksJson + "],\"explanation\":\"Verbo ser.\"}";
    }

    private static String multi(String content) {
        return "{\"type\":\"MULTI_BLANK\",\"content\":" + content + "}";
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

    private String textBox(String page) throws Exception {
        return id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
    }

    /** Two text boxes plus a multi-blank block linking them: soy / eres,ere. Returns {block, boxA, boxB}. */
    private String[] playable(String page) throws Exception {
        String a = textBox(page);
        String b = textBox(page);
        String block = id(create(blocksUrl(page), multi(content(
                blank(a, "[\"soy\"]") + "," + blank(b, "[\"eres\",\"ere\"]")))));
        return new String[] {block, a, b};
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_emptyDraft_isAllowed_andUpdateNeedsAtLeastOneBlank() throws Exception {
        String page = firstPage()[1];
        String box = textBox(page);
        String block = id(create(blocksUrl(page), multi(DRAFT)));
        String one = "/api/v1/admin/lesson-page-blocks/" + block;
        mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + DRAFT + "}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put(one).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(blank(box, "[\"soy\",\" SOY \"]")) + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.type").value("MULTI_BLANK"))
                .andExpect(jsonPath("$.content.blanks.length()").value(1))
                .andExpect(jsonPath("$.content.blanks[0].acceptedAnswers.length()").value(1));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + box + "')].activityId").value(block))
                .andExpect(jsonPath("$[?(@.id=='" + box + "')].activityRole").value("BLANK"));
        mvc.perform(delete(one).with(admin)).andExpect(status().isNoContent());
    }

    @Test
    void links_mustBeTextBoxesOfThePage_notUsedByAnotherActivity() throws Exception {
        String[] lp = firstPage();
        String[] first = playable(lp[1]);
        String button = id(create(blocksUrl(lp[1]), "{\"type\":\"BUTTON\",\"content\":{\"label\":\"B\","
                + "\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
        String free = textBox(lp[1]);
        String other = id(create(blocksUrl(lp[1]), multi(DRAFT)));
        String url = "/api/v1/admin/lesson-page-blocks/" + other;
        for (String bad : new String[] {button, first[1], UUID_NONE}) {
            mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + content(blank(bad, "[\"x\"]")) + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(blank(free, "[\"x\"]")) + "}"))
                .andExpect(status().isOk());
    }

    private static final String UUID_NONE = "00000000-0000-0000-0000-000000000001";

    @Test
    void deletingALinkedBox_dropsItsBlank_andDeletingTheActivityKeepsTheBoxes() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[1]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.blanks.length()").value(1));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[0]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(p[2]));
    }

    @Test
    void create_insideAGroup_isRefused() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"MULTI_BLANK\",\"parentId\":\"" + group + "\",\"content\":" + DRAFT + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void create_onATheoryLesson_isRefused() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons",
                "{\"title\":\"Teoría\",\"description\":\"d\",\"kind\":\"THEORY\"}"));
        String page = JsonPath.read(mvc.perform(get("/api/v1/admin/lessons/" + lesson + "/pages").with(admin))
                .andReturn().getResponse().getContentAsString(), "$[0].id");
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON).content(multi(DRAFT)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void access_isTeacherOnly() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON).content(multi(DRAFT)))
                .andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON).content(multi(DRAFT)))
                .andExpect(status().isUnauthorized());
    }

    // ---- US2: visitors -----------------------------------------------------------------

    @Test
    void publicLesson_showsOnlyTheInstructionAndBoxIds_andTagsTheBoxes() throws Exception {
        String[] lp = firstPage();
        String[] p = playable(lp[1]);
        create(blocksUrl(lp[1]), multi(DRAFT));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityRole").value("BLANK"))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").value(p[0]))
                .andExpect(jsonPath("$.pages[0].blocks[2].type").value("MULTI_BLANK"))
                .andExpect(jsonPath("$.pages[0].blocks[2].content.prompt").value("Completa"))
                .andExpect(jsonPath("$.pages[0].blocks[2].content.blankIds.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[2].content.blanks").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[2].content.explanation").doesNotExist());
    }

    @Test
    void check_allRight_ignoresCaseAndSpaces_andReturnsTheExplanation() throws Exception {
        String block = playable(firstPage()[1])[0];
        String res = check(block, "{\"answers\":[\"  SOY \",\"ere\"]}");
        assertTrue((Boolean) JsonPath.read(res, "$.correct"));
        assertEquals("Verbo ser.", JsonPath.read(res, "$.explanation"));
        assertEquals(List.of(true, true), JsonPath.read(res, "$.results"));
    }

    @Test
    void check_someWrong_flagsEachBox_andHidesTheExplanation() throws Exception {
        String block = playable(firstPage()[1])[0];
        String res = check(block, "{\"answers\":[\"soy\",\"nope\"]}");
        assertFalse((Boolean) JsonPath.read(res, "$.correct"));
        assertEquals(List.of(true, false), JsonPath.read(res, "$.results"));
        assertFalse(res.contains("explanation"));
        assertFalse(res.contains("eres"));
        assertEquals(List.of(false, false), JsonPath.read(check(block,
                "{\"answers\":[\"\",\"" + "x".repeat(501) + "\"]}"), "$.results"));
    }

    @Test
    void check_wrongLength_is422_andUnplayableOrOtherTypes_are404() throws Exception {
        String[] lp = firstPage();
        String block = playable(lp[1])[0];
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"answers\":[\"soy\"]}"))
                .andExpect(status().isUnprocessableEntity());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnprocessableEntity());
        String draft = id(create(blocksUrl(lp[1]), multi(DRAFT)));
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + draft + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"answers\":[]}"))
                .andExpect(status().isNotFound());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/reveal"))
                .andExpect(status().isNotFound());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

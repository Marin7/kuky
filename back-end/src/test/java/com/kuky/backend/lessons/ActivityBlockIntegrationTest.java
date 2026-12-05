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

class ActivityBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static String activityContent(String prompt, String explanation, String correct) {
        return "{\"prompt\":\"" + prompt + "\",\"explanation\":\"" + explanation + "\",\"correctButtonId\":"
                + (correct == null ? "null" : "\"" + correct + "\"") + "}";
    }

    private static String activityBody() {
        return "{\"type\":\"ACTIVITY\",\"content\":" + activityContent("¿Cómo se dice dog?", "perro = dog", null) + "}";
    }

    private static String buttonBody(String label, String parent) {
        return "{\"type\":\"BUTTON\",\"parentId\":" + (parent == null ? "null" : "\"" + parent + "\"")
                + ",\"content\":{\"label\":\"" + label + "\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}";
    }

    private static String textBody(String text) {
        return "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
                + "\"content\":[{\"type\":\"text\",\"text\":\"" + text + "\"}]}]}}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    /** Creates unit → lesson → page and returns {lessonId, pageId}. */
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

    private void setCorrect(String activity, String correct) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + activity).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + activityContent("¿Cómo se dice dog?", "perro = dog", correct) + "}"))
                .andExpect(status().isOk());
    }

    /** A playable activity with answers perro (correct), gato, pájaro; returns {activity, perro, gato, pajaro}. */
    private String[] playable(String page) throws Exception {
        String act = id(create(blocksUrl(page), activityBody()));
        String perro = id(create(blocksUrl(page), buttonBody("perro", act)));
        String gato = id(create(blocksUrl(page), buttonBody("gato", act)));
        String pajaro = id(create(blocksUrl(page), buttonBody("pájaro", act)));
        setCorrect(act, perro);
        return new String[] {act, perro, gato, pajaro};
    }

    private String check(String block, String json) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_activity_startsEmptyWithNoCorrectAnswer() throws Exception {
        String page = firstPage()[1];
        create(blocksUrl(page), textBody("antes"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(activityBody()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("ACTIVITY"))
                .andExpect(jsonPath("$.row").value(2))
                .andExpect(jsonPath("$.content.prompt").value("¿Cómo se dice dog?"))
                .andExpect(jsonPath("$.content.explanation").value("perro = dog"))
                .andExpect(jsonPath("$.content.correctButtonId").doesNotExist())
                .andExpect(jsonPath("$.children.length()").value(0));
    }

    @Test
    void create_activityWithACorrectAnswerAlready_isRefused() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"ACTIVITY\",\"content\":"
                                + activityContent("P", "", java.util.UUID.randomUUID().toString()) + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void buttonsInsideAnActivity_areItsAnswers_upToFour() throws Exception {
        String page = firstPage()[1];
        String act = id(create(blocksUrl(page), activityBody()));
        for (int i = 0; i < 4; i++) {
            create(blocksUrl(page), buttonBody("r" + i, act));
        }
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(buttonBody("r5", act)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].children.length()").value(4))
                .andExpect(jsonPath("$[0].children[0].type").value("BUTTON"));
    }

    @Test
    void anActivityTakesOnlyButtons_andNeverNests() throws Exception {
        String page = firstPage()[1];
        String act = id(create(blocksUrl(page), activityBody()));
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        for (String json : new String[] {
                "{\"type\":\"TEXT\",\"parentId\":\"" + act + "\",\"content\":{}}",
                "{\"type\":\"TEXT_INPUT\",\"parentId\":\"" + act + "\",\"content\":{\"label\":\"x\"}}",
                "{\"type\":\"ACTIVITY\",\"parentId\":\"" + act + "\",\"content\":" + activityContent("P", "", null) + "}",
                "{\"type\":\"ACTIVITY\",\"parentId\":\"" + group + "\",\"content\":" + activityContent("P", "", null) + "}"}) {
            mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isUnprocessableEntity());
        }
    }

    @Test
    void correctButton_mustBeOneOfTheActivitysAnswers() throws Exception {
        String page = firstPage()[1];
        String act = id(create(blocksUrl(page), activityBody()));
        String outside = id(create(blocksUrl(page), buttonBody("suelto", null)));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + act).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + activityContent("P", "", outside) + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deletingTheCorrectAnswer_clearsIt() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a[1]).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].content.correctButtonId").doesNotExist())
                .andExpect(jsonPath("$[0].children.length()").value(2));
    }

    @Test
    void movingTheCorrectAnswerOutOfTheActivity_clearsIt() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + a[0] + "\"],[\"" + a[1] + "\"]],\"groups\":{\"" + a[0]
                                + "\":[[\"" + a[2] + "\"],[\"" + a[3] + "\"]]}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].content.correctButtonId").doesNotExist())
                .andExpect(jsonPath("$[0].children.length()").value(2))
                .andExpect(jsonPath("$[1].type").value("BUTTON"));
    }

    @Test
    void layout_reordersAnswers_andRefusesForeignBlocksInAnActivity() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        String text = id(create(blocksUrl(page), textBody("hola")));
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + a[0] + "\"],[\"" + text + "\"]],\"groups\":{\"" + a[0]
                                + "\":[[\"" + a[3] + "\"],[\"" + a[2] + "\"],[\"" + a[1] + "\"]]}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].children[0].content.label").value("pájaro"))
                .andExpect(jsonPath("$[0].content.correctButtonId").value(a[1]));
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + a[0] + "\"]],\"groups\":{\"" + a[0] + "\":[[\"" + a[1]
                                + "\"],[\"" + a[2] + "\"],[\"" + a[3] + "\"],[\"" + text + "\"]]}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deletingTheActivity_deletesItsAnswers() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a[0]).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(0, blockRows(page));
    }

    @Test
    void ungroup_isRefusedForAnActivity() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + a[0] + "/ungroup").with(admin))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void nonTeachers_cannotManageActivities() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        String one = "/api/v1/admin/lesson-page-blocks/" + a[0];
        String update = "{\"content\":" + activityContent("Otra", "", null) + "}";
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content(activityBody()))
                .andExpect(status().isForbidden());
        mvc.perform(put(one).with(student).contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON).content(activityBody()))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
        assertEquals(5, blockRows(page));
    }

    // ---- US2: public view + check --------------------------------------------------------

    @Test
    void publicView_neverContainsTheAnswerOrExplanation() throws Exception {
        String[] ids = firstPage();
        create(blocksUrl(ids[1]), textBody("antes"));
        String[] a = playable(ids[1]);
        String json = mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks[1].type").value("ACTIVITY"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.prompt").value("¿Cómo se dice dog?"))
                .andExpect(jsonPath("$.pages[0].blocks[1].children.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[1].children[0].content.label").value("perro"))
                .andReturn().getResponse().getContentAsString();
        assertFalse(json.contains("correctButtonId"), json);
        assertFalse(json.contains("explanation"), json);
        assertFalse(json.contains("perro = dog"), json);
        assertFalse(json.contains(a[0] + "\",\"type\":\"BUTTON"), json);
    }

    @Test
    void publicView_hidesAnActivityThatIsNotPlayableYet() throws Exception {
        String[] ids = firstPage();
        String act = id(create(blocksUrl(ids[1]), activityBody()));
        create(blocksUrl(ids[1]), textBody("visible"));
        // No answers yet, then one answer, then two answers but none marked correct.
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1));
        String first = id(create(blocksUrl(ids[1]), buttonBody("a", act)));
        String second = id(create(blocksUrl(ids[1]), buttonBody("b", act)));
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1));
        setCorrect(act, first);
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("ACTIVITY"));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + second).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1));
    }

    @Test
    void check_rightAnswer_returnsCorrectAndExplanation_signedOut() throws Exception {
        String[] a = playable(firstPage()[1]);
        mvc.perform(post("/api/v1/lesson-page-blocks/" + a[0] + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"buttonId\":\"" + a[1] + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true))
                .andExpect(jsonPath("$.explanation").value("perro = dog"));
    }

    @Test
    void check_wrongAnswer_revealsNothingElse() throws Exception {
        String[] a = playable(firstPage()[1]);
        assertEquals("{\"correct\":false}", check(a[0], "{\"buttonId\":\"" + a[2] + "\"}"));
    }

    @Test
    void check_rightAnswerWithoutExplanation_omitsTheKey() throws Exception {
        String page = firstPage()[1];
        String act = id(create(blocksUrl(page), "{\"type\":\"ACTIVITY\",\"content\":"
                + activityContent("P", "", null) + "}"));
        String yes = id(create(blocksUrl(page), buttonBody("sí", act)));
        create(blocksUrl(page), buttonBody("no", act));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + act).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + activityContent("P", "", yes) + "}"))
                .andExpect(status().isOk());
        assertEquals("{\"correct\":true}", check(act, "{\"buttonId\":\"" + yes + "\"}"));
    }

    @Test
    void check_invalidAnswer_is422() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        String outside = id(create(blocksUrl(page), buttonBody("suelto", null)));
        for (String bad : new String[] {"{}", "{\"buttonId\":null}",
                "{\"buttonId\":\"" + java.util.UUID.randomUUID() + "\"}", "{\"buttonId\":\"" + outside + "\"}"}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + a[0] + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content(bad))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
    }

    @Test
    void check_unknownNonActivityOrUnplayable_is404() throws Exception {
        String page = firstPage()[1];
        String text = id(create(blocksUrl(page), textBody("hola")));
        String empty = id(create(blocksUrl(page), activityBody()));
        for (String id : new String[] {text, empty, java.util.UUID.randomUUID().toString()}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/check")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"buttonId\":\"" + java.util.UUID.randomUUID() + "\"}"))
                    .andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
        }
    }

    @Test
    void check_writesNothing() throws Exception {
        String[] a = playable(firstPage()[1]);
        String sql = "SELECT string_agg(id::text || updated_at::text || content::text, ',' ORDER BY id) "
                + "FROM lesson_page_blocks";
        String before = jdbc.queryForObject(sql, String.class);
        check(a[0], "{\"buttonId\":\"" + a[1] + "\"}");
        check(a[0], "{\"buttonId\":\"" + a[2] + "\"}");
        assertEquals(before, jdbc.queryForObject(sql, String.class));
    }

    @Test
    void check_usesTheLatestCorrectAnswerAfterAnEdit() throws Exception {
        String[] a = playable(firstPage()[1]);
        assertEquals(true, JsonPath.read(check(a[0], "{\"buttonId\":\"" + a[1] + "\"}"), "$.correct"));
        setCorrect(a[0], a[3]);
        assertEquals(false, JsonPath.read(check(a[0], "{\"buttonId\":\"" + a[1] + "\"}"), "$.correct"));
        assertEquals(true, JsonPath.read(check(a[0], "{\"buttonId\":\"" + a[3] + "\"}"), "$.correct"));
    }
}

package com.kuky.backend.lessons;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ClassPathResource;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.UUID;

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

/** Spec 074: activities link existing BUTTON blocks as their answers (replaces the 069 container model). */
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

    private static String activityContent(String prompt, String explanation, String correct, String... answers) {
        String ids = answers.length == 0 ? "" : "\"" + String.join("\",\"", answers) + "\"";
        return "{\"prompt\":\"" + prompt + "\",\"explanation\":\"" + explanation + "\",\"answerIds\":[" + ids
                + "],\"correctButtonId\":" + (correct == null ? "null" : "\"" + correct + "\"") + "}";
    }

    private static String activityBody(String correct, String... answers) {
        return "{\"type\":\"ACTIVITY\",\"content\":"
                + activityContent("¿Cómo se dice dog?", "perro = dog", correct, answers) + "}";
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

    private String button(String page, String label) throws Exception {
        return id(create(blocksUrl(page), buttonBody(label, null)));
    }

    private int blockRows(String page) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid", Integer.class, page);
        return n == null ? 0 : n;
    }

    private void putActivity(String activity, String correct, String... answers) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + activity).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + activityContent("¿Cómo se dice dog?", "perro = dog", correct, answers) + "}"))
                .andExpect(status().isOk());
    }

    /** Three buttons plus a playable activity linking them (perro correct); {activity, perro, gato, pajaro}. */
    private String[] playable(String page) throws Exception {
        String perro = button(page, "perro");
        String gato = button(page, "gato");
        String pajaro = button(page, "pájaro");
        String act = id(create(blocksUrl(page), activityBody(perro, perro, gato, pajaro)));
        return new String[] {act, perro, gato, pajaro};
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    private void refuses(String page, String json, int expected) throws Exception {
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(expected));
    }

    // ---- US1: linking --------------------------------------------------------------------

    @Test
    void create_activity_startsWithNoAnswers() throws Exception {
        String page = firstPage()[1];
        create(blocksUrl(page), textBody("antes"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(activityBody(null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("ACTIVITY"))
                .andExpect(jsonPath("$.row").value(2))
                .andExpect(jsonPath("$.content.answerIds.length()").value(0))
                .andExpect(jsonPath("$.content.correctButtonId").doesNotExist())
                .andExpect(jsonPath("$.children").doesNotExist());
    }

    @Test
    void linkingExistingButtons_keepsThemInTheLayout_andMarksThemInTheAdminView() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].type").value("BUTTON"))
                .andExpect(jsonPath("$[0].activityId").value(a[0]))
                .andExpect(jsonPath("$[2].activityId").value(a[0]))
                .andExpect(jsonPath("$[3].type").value("ACTIVITY"))
                .andExpect(jsonPath("$[3].content.answerIds.length()").value(3))
                .andExpect(jsonPath("$[3].content.correctButtonId").value(a[1]));
    }

    @Test
    void aButtonInsideAGroup_canBeLinked() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String inGroup = id(create(blocksUrl(page), buttonBody("en grupo", group)));
        String other = button(page, "otro");
        String act = id(create(blocksUrl(page), activityBody(inGroup, inGroup, other)));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].children[0].activityId").value(act));
    }

    @Test
    void buttonsCannotBeCreatedInsideAnActivity() throws Exception {
        String page = firstPage()[1];
        String act = id(create(blocksUrl(page), activityBody(null)));
        refuses(page, buttonBody("x", act), 422);
        refuses(page, "{\"type\":\"TEXT\",\"parentId\":\"" + act + "\",\"content\":{}}", 422);
    }

    @Test
    void anActivityNeverNests() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        refuses(page, "{\"type\":\"ACTIVITY\",\"parentId\":\"" + group + "\",\"content\":"
                + activityContent("P", "", null) + "}", 422);
    }

    @Test
    void invalidLinks_areRefused() throws Exception {
        String[] ids = firstPage();
        String page = ids[1];
        String b1 = button(page, "uno");
        String b2 = button(page, "dos");
        String text = id(create(blocksUrl(page), textBody("hola")));
        String linked = id(create(blocksUrl(page), activityBody(b1, b1, b2)));
        String other = id(create(blocksUrl(page), activityBody(null)));
        // another page of the lesson
        String page2 = id(create("/api/v1/admin/lessons/" + ids[0] + "/pages", body("Otra", "")));
        String foreign = button(page2, "ajeno");
        for (String bad : new String[] {
                activityBody(null, text),                       // not a button
                activityBody(null, UUID.randomUUID().toString()), // unknown
                activityBody(null, foreign),                    // other page
                activityBody(null, b1),                         // already linked elsewhere
                activityBody(null, b2, b2),                     // duplicate
                activityBody(b1, b2)}) {                        // correct not linked
            refuses(page, bad, 422);
            mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + other).with(admin)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(bad.replace("{\"type\":\"ACTIVITY\",\"content\":", "{\"content\":")))
                    .andExpect(status().isUnprocessableEntity());
        }
        // the first activity is untouched
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + linked + "')].content.answerIds.length()").value(2));
    }

    @Test
    void aFifthAnswer_isActivityFull() throws Exception {
        String page = firstPage()[1];
        String[] five = new String[5];
        for (int i = 0; i < 5; i++) {
            five[i] = button(page, "r" + i);
        }
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(activityBody(null, five)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
    }

    @Test
    void relinking_reordersAnswers_andFreesUnlinkedButtons() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        putActivity(a[0], a[1], a[3], a[1]); // reorder + unlink gato
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[3].content.answerIds[0]").value(a[3]))
                .andExpect(jsonPath("$[3].content.answerIds.length()").value(2))
                .andExpect(jsonPath("$[1].activityId").doesNotExist());
        // gato can now join another activity
        create(blocksUrl(page), activityBody(null, a[2]));
    }

    // ---- US3: consistency ----------------------------------------------------------------

    @Test
    void deletingTheCorrectAnswerButton_unlinksIt_andClearsTheCorrectAnswer() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a[1]).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[2].content.correctButtonId").doesNotExist())
                .andExpect(jsonPath("$[2].content.answerIds.length()").value(2));
    }

    @Test
    void deletingAnAnswer_keepsSoundOnCorrect() throws Exception {
        String page = firstPage()[1];
        String b1 = button(page, "uno");
        String b2 = button(page, "dos");
        String act = id(create(blocksUrl(page),
                activityBody(b1, b1, b2).replaceFirst("\"prompt\"", "\"soundOnCorrect\":true,\"prompt\"")));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + b2).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + act + "')].content.answerIds.length()").value(1))
                .andExpect(jsonPath("$[?(@.id=='" + act + "')].content.soundOnCorrect").value(true));
    }

    @Test
    void deletingAGroup_unlinksItsLinkedButtons() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String inGroup = id(create(blocksUrl(page), buttonBody("en grupo", group)));
        String other = button(page, "otro");
        String act = id(create(blocksUrl(page), activityBody(other, inGroup, other)));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + group).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + act + "')].content.answerIds.length()").value(1))
                .andExpect(jsonPath("$[?(@.id=='" + act + "')].content.correctButtonId").value(other));
    }

    @Test
    void deletingTheActivity_keepsItsButtons() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a[0]).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(3, blockRows(page));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].activityId").doesNotExist());
    }

    @Test
    void layoutMoves_neverChangeTheLinks_andActivitiesHoldNothing() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        // move perro (correct) into the group, others stay
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + a[2] + "\",\"" + a[3] + "\"],[\"" + a[0] + "\"],[\"" + group
                                + "\"]],\"groups\":{\"" + group + "\":[[\"" + a[1] + "\"]]}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[2].content.correctButtonId").value(a[1]))
                .andExpect(jsonPath("$[2].content.answerIds.length()").value(3))
                .andExpect(jsonPath("$[3].children[0].activityId").value(a[0]));
        // an activity entry in groups, or an activity inside a group, is refused
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + a[0] + "\"],[\"" + group + "\"],[\"" + a[2] + "\"],[\"" + a[3]
                                + "\"]],\"groups\":{\"" + a[0] + "\":[[\"" + a[1] + "\"]]}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + group + "\"],[\"" + a[2] + "\"],[\"" + a[3] + "\"],[\"" + a[1]
                                + "\"]],\"groups\":{\"" + group + "\":[[\"" + a[0] + "\"]]}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void ungroup_isRefusedForAnActivity() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + a[0] + "/ungroup").with(admin))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void theBlockLimitCountsTheActivityAndEveryButton() throws Exception {
        String page = firstPage()[1];
        for (int i = 0; i < 99; i++) {
            jdbc.update("INSERT INTO lesson_page_blocks (lesson_page_id, type, content, display_order, row_index) "
                    + "VALUES (?::uuid, 'BUTTON', '{\"label\":\"b\",\"color\":\"primary\",\"size\":\"MEDIUM\"}', ?, ?)",
                    page, i, i);
        }
        create(blocksUrl(page), activityBody(null));
        refuses(page, buttonBody("uno más", null), 409);
    }

    @Test
    void nonTeachers_cannotManageActivities() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        String one = "/api/v1/admin/lesson-page-blocks/" + a[0];
        String update = "{\"content\":" + activityContent("Otra", "", null) + "}";
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content(activityBody(null)))
                .andExpect(status().isForbidden());
        mvc.perform(put(one).with(student).contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON).content(activityBody(null)))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
        assertEquals(4, blockRows(page));
    }

    // ---- US2: public view + check --------------------------------------------------------

    @Test
    void publicView_tagsAnswerButtons_andNeverContainsTheAnswerOrExplanation() throws Exception {
        String[] ids = firstPage();
        String group = id(create(blocksUrl(ids[1]), "{\"type\":\"GROUP\",\"content\":{}}"));
        String inGroup = id(create(blocksUrl(ids[1]), buttonBody("perro", group)));
        String loose = button(ids[1], "gato");
        String free = button(ids[1], "suelto");
        String act = id(create(blocksUrl(ids[1]), activityBody(inGroup, inGroup, loose)));
        publishAll();
        String json = mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(4))
                .andExpect(jsonPath("$.pages[0].blocks[0].children[0].activityId").value(act))
                .andExpect(jsonPath("$.pages[0].blocks[1].activityId").value(act))
                .andExpect(jsonPath("$.pages[0].blocks[2].id").value(free))
                .andExpect(jsonPath("$.pages[0].blocks[2].activityId").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[3].type").value("ACTIVITY"))
                .andExpect(jsonPath("$.pages[0].blocks[3].content.prompt").value("¿Cómo se dice dog?"))
                .andExpect(jsonPath("$.pages[0].blocks[3].children").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertFalse(json.contains("correctButtonId"), json);
        assertFalse(json.contains("answerIds"), json);
        assertFalse(json.contains("explanation"), json);
        assertFalse(json.contains("perro = dog"), json);
    }

    @Test
    void publicView_hidesAnActivityThatIsNotPlayable_andLeavesItsButtonsInert() throws Exception {
        String[] ids = firstPage();
        String one = button(ids[1], "a");
        String two = button(ids[1], "b");
        String act = id(create(blocksUrl(ids[1]), activityBody(null, one, two))); // no correct answer
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist());
        putActivity(act, one, one, two);
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").value(act));
        putActivity(act, one, one); // one answer only
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist());
    }

    @Test
    void check_rightAnswer_returnsCorrectAndExplanation_signedOut() throws Exception {
        String[] a = playable(firstPage()[1]);
        publishAll();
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
        String yes = button(page, "sí");
        String no = button(page, "no");
        String act = id(create(blocksUrl(page), "{\"type\":\"ACTIVITY\",\"content\":"
                + activityContent("P", "", yes, yes, no) + "}"));
        assertEquals("{\"correct\":true}", check(act, "{\"buttonId\":\"" + yes + "\"}"));
    }

    @Test
    void check_invalidAnswer_is422() throws Exception {
        String page = firstPage()[1];
        String[] a = playable(page);
        String outside = button(page, "suelto");
        for (String bad : new String[] {"{}", "{\"buttonId\":null}",
                "{\"buttonId\":\"" + UUID.randomUUID() + "\"}", "{\"buttonId\":\"" + outside + "\"}"}) {
            publishAll();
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
        String empty = id(create(blocksUrl(page), activityBody(null)));
        for (String id : new String[] {text, empty, UUID.randomUUID().toString()}) {
            publishAll();
            mvc.perform(post("/api/v1/lesson-page-blocks/" + id + "/check")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"buttonId\":\"" + UUID.randomUUID() + "\"}"))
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
        putActivity(a[0], a[3], a[1], a[2], a[3]);
        assertEquals(false, JsonPath.read(check(a[0], "{\"buttonId\":\"" + a[1] + "\"}"), "$.correct"));
        assertEquals(true, JsonPath.read(check(a[0], "{\"buttonId\":\"" + a[3] + "\"}"), "$.correct"));
    }

    // ---- Spec 088: image answers -------------------------------------------------------

    /** A library picture (bytes irrelevant here) and its id. */
    private String libraryImage() {
        return jdbc.queryForObject("INSERT INTO lesson_images (file_name, content_type, byte_size, data) "
                + "VALUES ('a.png', 'image/png', 3, '\\x010203'::bytea) RETURNING id::text", String.class);
    }

    private static String imageBody(String imageId, String alt, String parent) {
        return "{\"type\":\"IMAGE\",\"imageId\":\"" + imageId + "\",\"parentId\":"
                + (parent == null ? "null" : "\"" + parent + "\"")
                + ",\"content\":{\"alt\":\"" + alt + "\",\"caption\":\"\"}}";
    }

    private String image(String page, String imageId, String alt) throws Exception {
        return id(create(blocksUrl(page), imageBody(imageId, alt, null)));
    }

    private String checkStatus(String activity, String json, int expected) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + activity + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(expected)).andReturn().getResponse().getContentAsString();
    }

    /** Two images (one in a group) + one button linked to a playable activity; {activity, manzana, pera, boton, lessonId, page, group}. */
    private String[] pictureQuestion() throws Exception {
        String[] lp = firstPage();
        String img = libraryImage();
        String group = id(create(blocksUrl(lp[1]), "{\"type\":\"GROUP\",\"content\":{}}"));
        String manzana = id(create(blocksUrl(lp[1]), imageBody(img, "manzana", group)));
        String pera = image(lp[1], img, "");
        String boton = button(lp[1], "ninguna");
        String act = id(create(blocksUrl(lp[1]), "{\"type\":\"ACTIVITY\",\"content\":"
                + activityContent("¿Cuál es la manzana?", "La manzana es roja.", manzana, manzana, pera, boton) + "}"));
        return new String[] {act, manzana, pera, boton, lp[0], lp[1], group};
    }

    @Test
    void imageAnswers_canBeLinked_mixedWithButtons_insideGroupsToo() throws Exception {
        String[] q = pictureQuestion();
        mvc.perform(get(blocksUrl(q[5])).with(admin))
                .andExpect(jsonPath("$[0].children[0].activityId").value(q[0]))
                .andExpect(jsonPath("$[0].children[0].activityRole").doesNotExist())
                .andExpect(jsonPath("$[1].type").value("IMAGE"))
                .andExpect(jsonPath("$[1].activityId").value(q[0]))
                .andExpect(jsonPath("$[1].activityRole").doesNotExist())
                .andExpect(jsonPath("$[2].activityId").value(q[0]))
                .andExpect(jsonPath("$[3].content.answerIds.length()").value(3))
                .andExpect(jsonPath("$[3].content.correctButtonId").value(q[1]));
        // four images only is fine too
        String img = libraryImage();
        String[] four = new String[4];
        for (int i = 0; i < 4; i++) {
            four[i] = image(q[5], img, "foto " + i);
        }
        create(blocksUrl(q[5]), activityBody(four[3], four));
    }

    @Test
    void imageAnswers_invalidLinksAreRefused() throws Exception {
        String[] q = pictureQuestion();
        String page = q[5];
        String img = libraryImage();
        String free = image(page, img, "libre");
        String text = id(create(blocksUrl(page), textBody("hola")));
        String input = id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        String page2 = id(create("/api/v1/admin/lessons/" + q[4] + "/pages", body("Otra", "")));
        String foreign = image(page2, img, "ajena");
        // an image already used by a matching activity
        String matchedLeft = image(page, img, "izq");
        String matchedRight = button(page, "der");
        create(blocksUrl(page), "{\"type\":\"MATCHING\",\"content\":{\"prompt\":\"\",\"explanation\":\"\",\"leftIds\":[\""
                + matchedLeft + "\"],\"rightIds\":[\"" + matchedRight + "\"],\"pairs\":[]}}");
        for (String bad : new String[] {
                activityBody(null, free, text),        // a text block
                activityBody(null, free, input),       // a text box
                activityBody(null, free, foreign),     // an image of another page
                activityBody(null, free, matchedLeft), // linked to a matching activity
                activityBody(null, free, q[2]),        // already an answer of another activity
                activityBody(q[1], free)}) {           // correct answer not among this activity's answers
            refuses(page, bad, 422);
        }
        String[] five = new String[5];
        for (int i = 0; i < 5; i++) {
            five[i] = image(page, img, "f" + i);
        }
        refuses(page, activityBody(null, five), 409);
    }

    @Test
    void imageAnswers_checkWithAnswerIdOrTheButtonIdAlias() throws Exception {
        String[] q = pictureQuestion();
        publishAll();
        assertEquals("{\"correct\":true,\"explanation\":\"La manzana es roja.\"}",
                checkStatus(q[0], "{\"answerId\":\"" + q[1] + "\"}", 200));
        assertEquals("{\"correct\":false}", checkStatus(q[0], "{\"answerId\":\"" + q[2] + "\"}", 200));
        assertEquals("{\"correct\":false}", checkStatus(q[0], "{\"answerId\":\"" + q[3] + "\"}", 200));
        // the older field still works, for images too
        assertEquals(true, JsonPath.read(checkStatus(q[0], "{\"buttonId\":\"" + q[1] + "\"}", 200), "$.correct"));
        // both fields naming the same answer are one answer
        assertEquals(true, JsonPath.read(checkStatus(q[0],
                "{\"answerId\":\"" + q[1] + "\",\"buttonId\":\"" + q[1] + "\"}", 200), "$.correct"));
        // both fields disagreeing, neither field, or an id that is not an answer → 422
        String unlinked = image(q[5], libraryImage(), "suelta");
        publishAll();
        for (String bad : new String[] {"{\"answerId\":\"" + q[1] + "\",\"buttonId\":\"" + q[2] + "\"}", "{}",
                "{\"answerId\":\"" + unlinked + "\"}"}) {
            checkStatus(q[0], bad, 422);
        }
    }

    @Test
    void imageAnswers_onlyThePublishedVersionIsChecked() throws Exception {
        String[] lp = firstPage();
        String img = libraryImage();
        String a = image(lp[1], img, "a");
        String b = image(lp[1], img, "b");
        String act = id(create(blocksUrl(lp[1]), activityBody(a, a, b)));
        // nothing published yet: the activity is not found for visitors
        checkStatus(act, "{\"answerId\":\"" + a + "\"}", 404);
        publishAll();
        assertEquals(true, JsonPath.read(checkStatus(act, "{\"answerId\":\"" + a + "\"}", 200), "$.correct"));
        // a draft change of the correct answer is ignored until published
        putActivity(act, b, a, b);
        assertEquals(true, JsonPath.read(checkStatus(act, "{\"answerId\":\"" + a + "\"}", 200), "$.correct"));
    }

    @Test
    void imageAnswers_publicViewTagsThem_andNeverLeaksTheKey() throws Exception {
        String[] q = pictureQuestion();
        String free = image(q[5], libraryImage(), "libre");
        publishAll();
        String json = mvc.perform(get("/api/v1/lessons/" + q[4]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks[0].children[0].activityId").value(q[0]))
                .andExpect(jsonPath("$.pages[0].blocks[0].children[0].activityRole").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[0].children[0].content.alt").value("manzana"))
                .andExpect(jsonPath("$.pages[0].blocks[1].activityId").value(q[0]))
                .andExpect(jsonPath("$.pages[0].blocks[2].activityId").value(q[0]))
                .andExpect(jsonPath("$.pages[0].blocks[3].type").value("ACTIVITY"))
                .andExpect(jsonPath("$.pages[0].blocks[4].id").value(free))
                .andExpect(jsonPath("$.pages[0].blocks[4].activityId").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertFalse(json.contains("correctButtonId"), json);
        assertFalse(json.contains("answerIds"), json);
        assertFalse(json.contains("explanation"), json);
        assertFalse(json.contains("La manzana es roja."), json);
    }

    @Test
    void imageAnswers_deletingTheCorrectImage_unlinksIt_andHidesTheActivity() throws Exception {
        String[] q = pictureQuestion();
        // the group holds the correct image (manzana); delete the loose image first
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + q[2]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(q[5])).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + q[0] + "')].content.answerIds.length()").value(2))
                .andExpect(jsonPath("$[?(@.id=='" + q[0] + "')].content.correctButtonId").value(q[1]));
        // deleting the group removes the correct image with it
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + q[6]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(q[5])).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + q[0] + "')].content.answerIds.length()").value(1))
                // a filter path yields a list, so a cleared (null) value reads as [null]
                .andExpect(jsonPath("$[?(@.id=='" + q[0] + "')].content.correctButtonId",
                        org.hamcrest.Matchers.contains(org.hamcrest.Matchers.nullValue())));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + q[4]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist());
    }

    @Test
    void imageAnswers_deletingTheActivityKeepsTheImages_andLibraryDeleteStaysGuarded() throws Exception {
        String[] lp = firstPage();
        String img = libraryImage();
        String a = image(lp[1], img, "a");
        String b = image(lp[1], img, "b");
        String act = id(create(blocksUrl(lp[1]), activityBody(a, a, b)));
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_IN_USE"));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + act).with(admin)).andExpect(status().isNoContent());
        assertEquals(2, blockRows(lp[1]));
        mvc.perform(get(blocksUrl(lp[1])).with(admin))
                .andExpect(jsonPath("$[0].activityId").doesNotExist())
                .andExpect(jsonPath("$[1].activityId").doesNotExist());
    }

    @Test
    void imageAnswers_movingAnImageIntoAGroup_keepsTheLink() throws Exception {
        String[] lp = firstPage();
        String img = libraryImage();
        String a = image(lp[1], img, "a");
        String b = image(lp[1], img, "b");
        String group = id(create(blocksUrl(lp[1]), "{\"type\":\"GROUP\",\"content\":{}}"));
        String act = id(create(blocksUrl(lp[1]), activityBody(a, a, b)));
        mvc.perform(put(blocksUrl(lp[1]) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + b + "\"],[\"" + group + "\"],[\"" + act + "\"]],"
                                + "\"groups\":{\"" + group + "\":[[\"" + a + "\"]]}}"))
                .andExpect(status().isOk());
        mvc.perform(get(blocksUrl(lp[1])).with(admin))
                .andExpect(jsonPath("$[1].children[0].activityId").value(act))
                .andExpect(jsonPath("$[2].content.correctButtonId").value(a));
    }

    // ---- US4: migration of 069 container activities --------------------------------------

    @Test
    void migrationV51_turnsChildButtonsIntoLinkedTopLevelBlocks() throws Exception {
        String page = firstPage()[1];
        String text = id(create(blocksUrl(page), textBody("antes")));
        String after = id(create(blocksUrl(page), textBody("después")));
        // Old-format activity: row of its own at order 1 (between the two texts), children inside it.
        UUID act = UUID.randomUUID();
        UUID c1 = UUID.randomUUID();
        UUID c2 = UUID.randomUUID();
        jdbc.update("UPDATE lesson_page_blocks SET display_order = 2, row_index = 2 WHERE id = ?::uuid", after);
        String btn = "'{\"label\":\"x\",\"color\":\"primary\",\"size\":\"MEDIUM\"}'::jsonb";
        jdbc.update("INSERT INTO lesson_page_blocks (id, lesson_page_id, type, content, display_order, row_index) "
                + "VALUES (?, ?::uuid, 'ACTIVITY', ?::jsonb, 1, 1)", act, page,
                "{\"prompt\":\"P\",\"explanation\":\"\",\"correctButtonId\":\"" + c2 + "\"}");
        jdbc.update("INSERT INTO lesson_page_blocks (id, lesson_page_id, type, content, display_order, row_index, parent_block_id) "
                + "VALUES (?, ?::uuid, 'BUTTON', " + btn + ", 0, 0, ?)", c1, page, act);
        jdbc.update("INSERT INTO lesson_page_blocks (id, lesson_page_id, type, content, display_order, row_index, parent_block_id) "
                + "VALUES (?, ?::uuid, 'BUTTON', " + btn + ", 1, 1, ?)", c2, page, act);

        String sql = new String(new ClassPathResource("db/migration/V51__linked_activity_answers.sql")
                .getInputStream().readAllBytes(), StandardCharsets.UTF_8);
        jdbc.execute(sql);

        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(5))
                .andExpect(jsonPath("$[0].id").value(text))
                .andExpect(jsonPath("$[1].id").value(act.toString()))
                .andExpect(jsonPath("$[1].content.answerIds[0]").value(c1.toString()))
                .andExpect(jsonPath("$[1].content.answerIds[1]").value(c2.toString()))
                .andExpect(jsonPath("$[1].content.correctButtonId").value(c2.toString()))
                .andExpect(jsonPath("$[2].id").value(c1.toString()))
                .andExpect(jsonPath("$[2].row").value(3))
                .andExpect(jsonPath("$[3].id").value(c2.toString()))
                .andExpect(jsonPath("$[3].row").value(4))
                .andExpect(jsonPath("$[2].activityId").value(act.toString()))
                .andExpect(jsonPath("$[4].id").value(after))
                .andExpect(jsonPath("$[4].row").value(5));
        assertEquals(5, blockRows(page));
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

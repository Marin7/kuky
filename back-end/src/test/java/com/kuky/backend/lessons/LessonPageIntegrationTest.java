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
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LessonPageIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lessons"); // cascades to lesson_pages
        jdbc.update("DELETE FROM units");
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private String createUnit(String course, String title) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/courses/" + course + "/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "Descripción")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String createLesson(String unit, String title) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "Descripción")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String createPage(String lesson, String title, String description) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, description)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private int pageRows(String lesson) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_pages WHERE lesson_id = ?::uuid", Integer.class, lesson);
        return n == null ? 0 : n;
    }

    // ---- US1: public read --------------------------------------------------------------

    @Test
    void publicView_returnsLessonBreadcrumbAndPagesInOrder_withoutAuth() throws Exception {
        String unit = createUnit("b1", "Unidad uno");
        String lesson = createLesson(unit, "Lección uno");
        createPage(lesson, "Primera", "Intro");
        createPage(lesson, "Segunda", "");
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lesson.id").value(lesson))
                .andExpect(jsonPath("$.lesson.title").value("Lección uno"))
                .andExpect(jsonPath("$.lesson.unitId").value(unit))
                .andExpect(jsonPath("$.lesson.unitTitle").value("Unidad uno"))
                .andExpect(jsonPath("$.lesson.courseId").value("b1"))
                .andExpect(jsonPath("$.pages.length()").value(2))
                .andExpect(jsonPath("$.pages[0].title").value("Primera"))
                .andExpect(jsonPath("$.pages[0].description").value("Intro"))
                .andExpect(jsonPath("$.pages[1].title").value("Segunda"))
                .andExpect(jsonPath("$.pages[1].description").value(""));
    }

    @Test
    void publicView_lessonWithoutPages_hasEmptyList() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "Vacía");
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages.length()").value(0));
    }

    @Test
    void publicView_unknownLesson_is404() throws Exception {
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + UUID.randomUUID()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_NOT_FOUND"));
    }

    // ---- US2: admin --------------------------------------------------------------------

    @Test
    void create_appendsInOrder_andListsAll() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        createPage(lesson, "Uno", "a");
        mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("  Dos  ", "b")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Dos"))
                .andExpect(jsonPath("$.lessonId").value(lesson))
                .andExpect(jsonPath("$.position").value(2));
        mvc.perform(get("/api/v1/admin/lessons/" + lesson + "/pages").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Uno"))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].title").value("Dos"));
    }

    @Test
    void create_allowsEmptyOrMissingDescription_butNotBlankTitleOrTooLong() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        String url = "/api/v1/admin/lessons/" + lesson + "/pages";
        mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Sin descripción\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.description").value(""));
        createPage(lesson, "Vacía", "");
        for (String bad : new String[]{
                body("", "d"), body("   ", "d"), body("x".repeat(101), "d"), body("t", "y".repeat(301))}) {
            mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(bad))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
        assertEquals(2, pageRows(lesson));
    }

    @Test
    void create_unknownLesson_is404() throws Exception {
        mvc.perform(post("/api/v1/admin/lessons/" + UUID.randomUUID() + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_NOT_FOUND"));
    }

    @Test
    void update_changesTextOnly_keepsPosition() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        createPage(lesson, "Uno", "a");
        String second = createPage(lesson, "Dos", "b");
        mvc.perform(put("/api/v1/admin/lesson-pages/" + second).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Dos bis", "")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Dos bis"))
                .andExpect(jsonPath("$.description").value(""))
                .andExpect(jsonPath("$.position").value(2));
        mvc.perform(put("/api/v1/admin/lesson-pages/" + second).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("", "x")))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/admin/lesson-pages/" + UUID.randomUUID()).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
    }

    @Test
    void delete_renumbersRemainingPages() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        String first = createPage(lesson, "Uno", "");
        createPage(lesson, "Dos", "");
        createPage(lesson, "Tres", "");
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + first).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/lessons/" + lesson + "/pages").with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Dos"))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].title").value("Tres"))
                .andExpect(jsonPath("$[1].position").value(2));
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + first).with(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
    }

    @Test
    void create_atFiftyPages_isRefused_andFreesUpAfterDelete() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        String last = null;
        for (int i = 1; i <= 50; i++) {
            last = createPage(lesson, "P" + i, "");
        }
        mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("P51", "")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_LIMIT_REACHED"));
        assertEquals(50, pageRows(lesson));
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + last).with(admin))
                .andExpect(status().isNoContent());
        createPage(lesson, "P51", "");
        assertEquals(50, pageRows(lesson));
    }

    @Test
    void admin_endpoints_requireAdmin() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        String page = createPage(lesson, "Uno", "");
        String list = "/api/v1/admin/lessons/" + lesson + "/pages";
        String one = "/api/v1/admin/lesson-pages/" + page;
        mvc.perform(get(list)).andExpect(status().isUnauthorized());
        mvc.perform(get(list).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(list).with(student)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isForbidden());
        mvc.perform(put(one).with(student)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
        assertEquals(1, pageRows(lesson));
    }

    // ---- reorder -------------------------------------------------------------------------

    @Test
    void reorder_persistsNewOrder_andKeepsBlocksWithTheirPage() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        String a = createPage(lesson, "A", "");
        String b = createPage(lesson, "B", "");
        String c = createPage(lesson, "C", "");
        mvc.perform(post("/api/v1/admin/lesson-pages/" + a + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
                                + "\"content\":[{\"type\":\"text\",\"text\":\"de A\"}]}]}}"))
                .andExpect(status().isCreated());
        mvc.perform(put("/api/v1/admin/lessons/" + lesson + "/pages/order").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orderedIds\":[\"" + c + "\",\"" + a + "\",\"" + b + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(c))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].id").value(a))
                .andExpect(jsonPath("$[2].id").value(b));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.pages[0].title").value("C"))
                .andExpect(jsonPath("$.pages[1].title").value("A"))
                .andExpect(jsonPath("$.pages[1].blocks[0].content.content[0].content[0].text").value("de A"))
                .andExpect(jsonPath("$.pages[2].title").value("B"));
    }

    @Test
    void reorder_rejectsMismatchedIds_andNonTeachers() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        String a = createPage(lesson, "A", "");
        String b = createPage(lesson, "B", "");
        String url = "/api/v1/admin/lessons/" + lesson + "/pages/order";
        for (String ids : new String[] {"[\"" + a + "\"]", "[\"" + a + "\",\"" + a + "\"]",
                "[\"" + a + "\",\"" + UUID.randomUUID() + "\"]"}) {
            mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"orderedIds\":" + ids + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        String ok = "{\"orderedIds\":[\"" + b + "\",\"" + a + "\"]}";
        mvc.perform(put(url).with(student).contentType(MediaType.APPLICATION_JSON).content(ok))
                .andExpect(status().isForbidden());
        mvc.perform(put(url).contentType(MediaType.APPLICATION_JSON).content(ok))
                .andExpect(status().isUnauthorized());
        mvc.perform(put("/api/v1/admin/lessons/" + UUID.randomUUID() + "/pages/order").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(ok))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/admin/lessons/" + lesson + "/pages").with(admin))
                .andExpect(jsonPath("$[0].id").value(a))
                .andExpect(jsonPath("$[1].id").value(b));
    }

    // ---- US3: pages follow their lesson ------------------------------------------------

    @Test
    void movingLesson_keepsItsPages() throws Exception {
        String u1 = createUnit("b1", "U1");
        String u2 = createUnit("a2", "U2");
        String lesson = createLesson(u1, "L1");
        createPage(lesson, "Uno", "a");
        createPage(lesson, "Dos", "b");
        mvc.perform(put("/api/v1/admin/lessons/" + lesson + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + u2 + "\"}"))
                .andExpect(status().isOk());
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.lesson.unitId").value(u2))
                .andExpect(jsonPath("$.pages.length()").value(2))
                .andExpect(jsonPath("$.pages[0].title").value("Uno"))
                .andExpect(jsonPath("$.pages[1].title").value("Dos"));
    }

    @Test
    void deletingLesson_removesItsPages() throws Exception {
        String lesson = createLesson(createUnit("b1", "U1"), "L1");
        createPage(lesson, "Uno", "");
        createPage(lesson, "Dos", "");
        mvc.perform(delete("/api/v1/admin/lessons/" + lesson).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(0, pageRows(lesson));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson)).andExpect(status().isNotFound());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

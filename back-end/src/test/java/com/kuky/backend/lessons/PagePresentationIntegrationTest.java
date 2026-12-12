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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Spec 085: a page's presentation (scrolling page or slide) — saved into the draft, published/discarded
 * with the page, shown published in the public lesson and draft in the preview; theory lessons refuse
 * SLIDE; malformed values; teacher-only.
 */
class PagePresentationIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lessons"); // cascades to pages and both block tables
        jdbc.update("DELETE FROM units");
    }

    // ---- helpers ---------------------------------------------------------------------------

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private static String presentation(String value) {
        return "{\"presentation\":\"" + value + "\"}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private String unit() throws Exception {
        return id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
    }

    private String lesson(String unit) throws Exception {
        return id(create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción")));
    }

    private String page(String lesson) throws Exception {
        return id(create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", "")));
    }

    private ResultActions putPresentation(String page, String json, RequestPostProcessor who) throws Exception {
        MockHttpServletRequestBuilder req = put("/api/v1/admin/lesson-pages/" + page + "/presentation")
                .contentType(MediaType.APPLICATION_JSON).content(json);
        return mvc.perform(who == null ? req : req.with(who));
    }

    private void publish(String page) throws Exception {
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin))
                .andExpect(status().isOk());
    }

    private ResultActions publicLesson(String lesson) throws Exception {
        return mvc.perform(get("/api/v1/lessons/" + lesson));
    }

    // ---- tests -----------------------------------------------------------------------------

    @Test
    void newPagesAreFlowEverywhere() throws Exception {
        String lesson = lesson(unit());
        String page = page(lesson);
        publish(page);

        mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andExpect(jsonPath("$.presentation").value("FLOW"));
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/preview").with(admin))
                .andExpect(jsonPath("$.presentation").value("FLOW"));
        publicLesson(lesson).andExpect(jsonPath("$.pages[0].presentation").value("FLOW"));
    }

    @Test
    void switchingChangesOnlyTheDraftUntilPublished() throws Exception {
        String lesson = lesson(unit());
        String page = page(lesson);
        publish(page);

        putPresentation(page, presentation("SLIDE"), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.presentation").value("SLIDE"))
                .andExpect(jsonPath("$.status").value("CHANGED"));

        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/preview").with(admin))
                .andExpect(jsonPath("$.presentation").value("SLIDE"));
        publicLesson(lesson).andExpect(jsonPath("$.pages[0].presentation").value("FLOW"));

        publish(page);
        publicLesson(lesson).andExpect(jsonPath("$.pages[0].presentation").value("SLIDE"));
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
    }

    @Test
    void neverPublishedPageStaysDraft() throws Exception {
        String page = page(lesson(unit()));
        putPresentation(page, presentation("SLIDE"), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.presentation").value("SLIDE"))
                .andExpect(jsonPath("$.status").value("DRAFT"));
    }

    @Test
    void sameValueDoesNotMarkTheDraftChanged() throws Exception {
        String page = page(lesson(unit()));
        publish(page);
        putPresentation(page, presentation("FLOW"), admin)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
    }

    @Test
    void discardRestoresThePublishedPresentation() throws Exception {
        String lesson = lesson(unit());
        String page = page(lesson);
        putPresentation(page, presentation("SLIDE"), admin).andExpect(status().isOk());
        publish(page);

        putPresentation(page, presentation("FLOW"), admin)
                .andExpect(jsonPath("$.status").value("CHANGED"));
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/discard").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.presentation").value("SLIDE"))
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
        publicLesson(lesson).andExpect(jsonPath("$.pages[0].presentation").value("SLIDE"));
    }

    @Test
    void theoryLessonRefusesSlide() throws Exception {
        String lesson = id(create("/api/v1/admin/units/" + unit() + "/lessons",
                "{\"title\":\"Teoría\",\"description\":\"D\",\"kind\":\"THEORY\"}"));
        String page = jdbc.queryForObject("SELECT id FROM lesson_pages WHERE lesson_id = ?",
                UUID.class, UUID.fromString(lesson)).toString();

        putPresentation(page, presentation("SLIDE"), admin)
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andExpect(jsonPath("$.presentation").value("FLOW"));

        putPresentation(page, presentation("FLOW"), admin).andExpect(status().isOk());
    }

    @Test
    void invalidValuesAreRejected() throws Exception {
        String page = page(lesson(unit()));
        putPresentation(page, presentation("GRID"), admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putPresentation(page, "{}", admin)
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        putPresentation(page, "{\"presentation\":null}", admin)
                .andExpect(status().isBadRequest());
    }

    @Test
    void teacherOnlyAndUnknownPage() throws Exception {
        String page = page(lesson(unit()));
        putPresentation(page, presentation("SLIDE"), null).andExpect(status().isUnauthorized());
        putPresentation(page, presentation("SLIDE"), student).andExpect(status().isForbidden());
        putPresentation(UUID.randomUUID().toString(), presentation("SLIDE"), admin)
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
    }
}

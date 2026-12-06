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

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TheoryLessonIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        clean();
    }

    @AfterEach
    void cleanUp() {
        clean();
    }

    private void clean() {
        jdbc.update("DELETE FROM lessons"); // cascades to pages and blocks
        jdbc.update("DELETE FROM units");
    }

    private static String body(String title, String kind) {
        return "{\"title\":\"" + title + "\",\"description\":\"Descripción\""
                + (kind == null ? "" : ",\"kind\":\"" + kind + "\"") + "}";
    }

    private static String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private String unit(String title) throws Exception {
        return id(create("/api/v1/admin/courses/b1/units",
                "{\"title\":\"" + title + "\",\"description\":\"Descripción\"}"));
    }

    private String lesson(String unit, String title, String kind) throws Exception {
        return id(create("/api/v1/admin/units/" + unit + "/lessons", body(title, kind)));
    }

    private String onlyPage(String lesson) throws Exception {
        String json = mvc.perform(get("/api/v1/admin/lessons/" + lesson + "/pages").with(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$[0].id");
    }

    private String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private static final String DOC = "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
            + "\"content\":[{\"type\":\"text\",\"text\":\"Hola\"}]}]}";

    private static String block(String type, String content, String parent) {
        return "{\"type\":\"" + type + "\",\"content\":" + content
                + (parent == null ? "" : ",\"parentId\":\"" + parent + "\"") + "}";
    }

    @Test
    void theoryLessonGetsOneTitledPage() throws Exception {
        String u = unit("U1");
        mvc.perform(post("/api/v1/admin/units/" + u + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Presente", "THEORY")))
                .andExpect(status().isCreated()).andExpect(jsonPath("$.kind").value("THEORY"));
        String l = jdbc.queryForObject("SELECT id::text FROM lessons", String.class);
        mvc.perform(get("/api/v1/admin/lessons/" + l + "/pages").with(admin))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("Presente"))
                .andExpect(jsonPath("$[0].lessonKind").value("THEORY"));
    }

    @Test
    void kindDefaultsToRegularAndRejectsUnknownValues() throws Exception {
        String u = unit("U1");
        String l = lesson(u, "Normal", null);
        mvc.perform(get("/api/v1/admin/lessons/" + l + "/pages").with(admin))
                .andExpect(jsonPath("$.length()").value(0));
        mvc.perform(post("/api/v1/admin/units/" + u + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Otra", "WEIRD")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void theoryLessonKeepsItsSinglePage() throws Exception {
        String l = lesson(unit("U1"), "Presente", "THEORY");
        String page = onlyPage(l);
        mvc.perform(post("/api/v1/admin/lessons/" + l + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Otra", null)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("THEORY_LESSON_SINGLE_PAGE"));
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("THEORY_LESSON_SINGLE_PAGE"));
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Nuevo título", null)))
                .andExpect(status().isOk());
    }

    @Test
    void movingKeepsKindAndPageAndUpdateCannotChangeKind() throws Exception {
        String u1 = unit("U1");
        String u2 = unit("U2");
        String l = lesson(u1, "Presente", "THEORY");
        mvc.perform(put("/api/v1/admin/lessons/" + l + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + u2 + "\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.kind").value("THEORY"));
        mvc.perform(put("/api/v1/admin/lessons/" + l).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Presente 2\",\"description\":\"D\",\"kind\":\"REGULAR\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.kind").value("THEORY"));
        onlyPage(l);
    }

    @Test
    void theoryPageAcceptsReadingBlocksOnly() throws Exception {
        String page = onlyPage(lesson(unit("U1"), "Presente", "THEORY"));
        String group = id(create(blocksUrl(page), block("GROUP", "{}", null)));
        create(blocksUrl(page), block("TEXT", DOC, null));
        create(blocksUrl(page), block("TEXT", DOC, group));
        for (String type : List.of("BUTTON", "TEXT_INPUT", "ACTIVITY", "FILL_ANSWER",
                "DRAG_DROP_LINKED")) {
            mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content(block(type, "{}", null)))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(block("BUTTON", "{\"label\":\"x\",\"color\":\"primary\",\"size\":\"MEDIUM\"}",
                                group)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void regularLessonStillAcceptsButtons() throws Exception {
        String l = lesson(unit("U1"), "Normal", null);
        String page = id(create("/api/v1/admin/lessons/" + l + "/pages", body("Página", null)));
        create(blocksUrl(page), block("BUTTON",
                "{\"label\":\"x\",\"color\":\"primary\",\"size\":\"MEDIUM\"}", null));
    }

    @Test
    void publicResponsesCarryKindInOrder() throws Exception {
        String u = unit("U1");
        lesson(u, "Teoría uno", "THEORY");
        String regular = lesson(u, "Práctica", null);
        mvc.perform(get("/api/v1/units/" + u + "/lessons"))
                .andExpect(jsonPath("$.lessons[0].kind").value("THEORY"))
                .andExpect(jsonPath("$.lessons[1].kind").value("REGULAR"))
                .andExpect(jsonPath("$.lessons[1].id").value(regular));
        String theory = jdbc.queryForObject("SELECT id::text FROM lessons WHERE kind = 'THEORY'", String.class);
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + theory))
                .andExpect(jsonPath("$.lesson.kind").value("THEORY"))
                .andExpect(jsonPath("$.pages.length()").value(1));
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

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

/** Arrangement of a page's blocks in rows (spec 065). Runs in CI against Postgres. */
class PageBlockLayoutIntegrationTest extends AbstractIntegrationTest {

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

    private String create(String url, String json) throws Exception {
        String res = mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(res, "$.id");
    }

    private String createBlock(String page, String text) throws Exception {
        String doc = "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":"
                + "[{\"type\":\"text\",\"text\":\"" + text + "\"}]}]}";
        return create("/api/v1/admin/lesson-pages/" + page + "/blocks",
                "{\"type\":\"TEXT\",\"content\":" + doc + "}");
    }

    /** Returns {lesson, page}. */
    private String[] lessonAndPage() throws Exception {
        String unit = create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción"));
        String lesson = create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción"));
        String page = create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", ""));
        return new String[] {lesson, page};
    }

    private static String rows(String[]... rows) {
        StringBuilder sb = new StringBuilder("{\"rows\":[");
        for (int r = 0; r < rows.length; r++) {
            sb.append(r == 0 ? "[" : ",[");
            for (int i = 0; i < rows[r].length; i++) {
                sb.append(i == 0 ? "" : ",").append("\"").append(rows[r][i]).append("\"");
            }
            sb.append("]");
        }
        return sb.append("]}").toString();
    }

    private static String[] row(String... ids) {
        return ids;
    }

    private String layoutUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks/layout";
    }

    @Test
    void newBlocks_areEachTheirOwnRow() throws Exception {
        String page = lessonAndPage()[1];
        createBlock(page, "A");
        createBlock(page, "B");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].row").value(1))
                .andExpect(jsonPath("$[1].row").value(2));
    }

    @Test
    void layout_persists_andPublicViewShowsRows() throws Exception {
        String[] lp = lessonAndPage();
        String a = createBlock(lp[1], "A");
        String b = createBlock(lp[1], "B");
        String c = createBlock(lp[1], "C");
        mvc.perform(put(layoutUrl(lp[1])).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(rows(row(c, a), row(b))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(c))
                .andExpect(jsonPath("$[0].row").value(1))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].id").value(a))
                .andExpect(jsonPath("$[1].row").value(1))
                .andExpect(jsonPath("$[2].id").value(b))
                .andExpect(jsonPath("$[2].row").value(2));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks[0].id").value(c))
                .andExpect(jsonPath("$.pages[0].blocks[0].row").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[1].id").value(a))
                .andExpect(jsonPath("$.pages[0].blocks[1].row").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[2].row").value(2));
    }

    @Test
    void rowOfSix_accepted_rowOfSeven_rejected() throws Exception {
        String page = lessonAndPage()[1];
        String a = createBlock(page, "A");
        String b = createBlock(page, "B");
        String c = createBlock(page, "C");
        String d = createBlock(page, "D");
        String e = createBlock(page, "E");
        String f = createBlock(page, "F");
        String g = createBlock(page, "G");
        mvc.perform(put(layoutUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(rows(row(a, b, c, d, e, f), row(g))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[5].row").value(1))
                .andExpect(jsonPath("$[6].row").value(2));
        mvc.perform(put(layoutUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(rows(row(a, b, c, d, e, f, g))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        // unchanged after the rejected request
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[6].row").value(2));
    }

    @Test
    void invalidLayouts_areRefused_andNothingChanges() throws Exception {
        String page = lessonAndPage()[1];
        String a = createBlock(page, "A");
        String b = createBlock(page, "B");
        String ghost = UUID.randomUUID().toString();
        for (String json : new String[] {
                rows(row(a)),
                rows(row(a), row(a), row(b)),
                rows(row(a), row(b), row(ghost)),
                rows(row(a), row(ghost)),
                rows(row(a, b), row()),
                "{\"rows\":[]}"}) {
            mvc.perform(put(layoutUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(put(layoutUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].id").value(a))
                .andExpect(jsonPath("$[0].row").value(1))
                .andExpect(jsonPath("$[1].id").value(b))
                .andExpect(jsonPath("$[1].row").value(2));
    }

    @Test
    void layout_unknownPage_is404() throws Exception {
        mvc.perform(put(layoutUrl(UUID.randomUUID().toString())).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"rows\":[]}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void layout_requiresTeacher() throws Exception {
        String page = lessonAndPage()[1];
        String a = createBlock(page, "A");
        String json = rows(row(a));
        mvc.perform(put(layoutUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isForbidden());
        mvc.perform(put(layoutUrl(page)).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void deleting_compactsRowsAndOrder() throws Exception {
        String page = lessonAndPage()[1];
        String a = createBlock(page, "A");
        String b = createBlock(page, "B");
        String c = createBlock(page, "C");
        mvc.perform(put(layoutUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(rows(row(a, b), row(c))))
                .andExpect(status().isOk());
        // removing one of a pair leaves a normal single-block row
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(b))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[0].row").value(1))
                .andExpect(jsonPath("$[1].id").value(c))
                .andExpect(jsonPath("$[1].position").value(2))
                .andExpect(jsonPath("$[1].row").value(2));
        // removing a whole row closes the gap
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + b).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].row").value(1));
        // a new block lands in its own row at the end
        createBlock(page, "D");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[1].row").value(2));
    }

    @Test
    void legacyRows_backfilledSoEachBlockIsItsOwnRow() throws Exception {
        String page = lessonAndPage()[1];
        createBlock(page, "A");
        createBlock(page, "B");
        // Simulate rows written before V42 ran (row_index = display_order) and read them back.
        jdbc.update("UPDATE lesson_page_blocks SET row_index = display_order WHERE lesson_page_id = ?::uuid", page);
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].row").value(1))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].row").value(2))
                .andExpect(jsonPath("$[1].position").value(2));
        assertEquals(2, jdbc.queryForObject(
                "SELECT count(DISTINCT row_index) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid",
                Integer.class, page));
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

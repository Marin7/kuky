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

class PageBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static String textDoc(String text) {
        return "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":"
                + "[{\"type\":\"text\",\"text\":\"" + text + "\"}]}]}";
    }

    private static String blockBody(String doc) {
        return "{\"type\":\"TEXT\",\"content\":" + doc + "}";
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

    private String createPage(String lesson, String title) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String createBlock(String page, String text) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(blockBody(textDoc(text))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String firstPage() throws Exception {
        String unit = createUnit("b1", "Unidad");
        String lesson = createLesson(unit, "Lección");
        return createPage(lesson, "Página");
    }

    private int blockRows(String page) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid", Integer.class, page);
        return n == null ? 0 : n;
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_appendsAtEnd_andKeepsAllowedFormatting() throws Exception {
        String page = firstPage();
        String doc = "{\"type\":\"doc\",\"content\":[{\"type\":\"heading\",\"attrs\":{\"level\":2},"
                + "\"content\":[{\"type\":\"text\",\"text\":\"Título\"}]},{\"type\":\"paragraph\",\"content\":"
                + "[{\"type\":\"text\",\"text\":\"fuerte\",\"marks\":[{\"type\":\"bold\"}]}]}]}";
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(blockBody(doc)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("TEXT"))
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.content.content[0].type").value("heading"))
                .andExpect(jsonPath("$.content.content[1].content[0].marks[0].type").value("bold"));
        createBlock(page, "segundo");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].position").value(2))
                .andExpect(jsonPath("$[1].content.content[0].content[0].text").value("segundo"));
    }

    @Test
    void update_changesOnlyContent() throws Exception {
        String page = firstPage();
        String a = createBlock(page, "uno");
        createBlock(page, "dos");
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + textDoc("cambiado") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.content.content[0].content[0].text").value("cambiado"));
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[1].content.content[0].content[0].text").value("dos"));
    }

    @Test
    void delete_compactsPositions() throws Exception {
        String page = firstPage();
        createBlock(page, "uno");
        String b = createBlock(page, "dos");
        createBlock(page, "tres");
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + b).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].position").value(2))
                .andExpect(jsonPath("$[1].content.content[0].content[0].text").value("tres"));
    }

    @Test
    void create_refusesThe101stBlock() throws Exception {
        String page = firstPage();
        for (int i = 0; i < 100; i++) {
            createBlock(page, "b" + i);
        }
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(blockBody(textDoc("extra"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
        assertEquals(100, blockRows(page));
    }

    @Test
    void create_rejectsEmptyTooLongAndUnknownType() throws Exception {
        String page = firstPage();
        String url = "/api/v1/admin/lesson-pages/" + page + "/blocks";
        mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(blockBody("{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\"}]}")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(blockBody(textDoc("   "))))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(blockBody(textDoc("x".repeat(10_001)))))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"IMAGE\",\"content\":" + textDoc("x") + "}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(blockBody(textDoc("x".repeat(10_000)))))
                .andExpect(status().isCreated());
        assertEquals(1, blockRows(page));
    }

    @Test
    void nonTeachers_areRefusedOnEveryAdminEndpoint() throws Exception {
        String page = firstPage();
        String block = createBlock(page, "uno");
        String blocks = "/api/v1/admin/lesson-pages/" + page + "/blocks";
        String one = "/api/v1/admin/lesson-page-blocks/" + block;
        String json = "{\"content\":" + textDoc("x") + "}";
        for (RequestPostProcessor who : new RequestPostProcessor[] {student}) {
            mvc.perform(get(blocks).with(who)).andExpect(status().isForbidden());
            mvc.perform(post(blocks).with(who).contentType(MediaType.APPLICATION_JSON)
                    .content(blockBody(textDoc("x")))).andExpect(status().isForbidden());
            mvc.perform(put(one).with(who).contentType(MediaType.APPLICATION_JSON).content(json))
                    .andExpect(status().isForbidden());
            mvc.perform(put(blocks + "/layout").with(who).contentType(MediaType.APPLICATION_JSON)
                    .content("{\"rows\":[[\"" + block + "\"]]}")).andExpect(status().isForbidden());
            mvc.perform(delete(one).with(who)).andExpect(status().isForbidden());
        }
        mvc.perform(get(blocks)).andExpect(status().isUnauthorized());
        mvc.perform(post(blocks).contentType(MediaType.APPLICATION_JSON).content(blockBody(textDoc("x"))))
                .andExpect(status().isUnauthorized());
        mvc.perform(put(one).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
        assertEquals(1, blockRows(page));
    }

    @Test
    void unknownPageOrBlock_is404() throws Exception {
        String missing = UUID.randomUUID().toString();
        mvc.perform(get("/api/v1/admin/lesson-pages/" + missing + "/blocks").with(admin))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_FOUND"));
        mvc.perform(post("/api/v1/admin/lesson-pages/" + missing + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(blockBody(textDoc("x"))))
                .andExpect(status().isNotFound());
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + missing).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + textDoc("x") + "}"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + missing).with(admin))
                .andExpect(status().isNotFound());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + missing).with(admin)).andExpect(status().isNotFound());
    }

    @Test
    void adminGetPage_returnsPageContext() throws Exception {
        String page = firstPage();
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(page))
                .andExpect(jsonPath("$.title").value("Página"));
    }

    // ---- US2: public view ----------------------------------------------------------------

    @Test
    void publicView_includesBlocksInOrder_andEmptyListWhenNone() throws Exception {
        String unit = createUnit("b1", "Unidad");
        String lesson = createLesson(unit, "Lección");
        String p1 = createPage(lesson, "Primera");
        createPage(lesson, "Segunda");
        createBlock(p1, "uno");
        createBlock(p1, "dos");
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("TEXT"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text").value("uno"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.content[0].content[0].text").value("dos"))
                .andExpect(jsonPath("$.pages[1].blocks.length()").value(0));
    }

    @Test
    void publicView_doesNotMixBlocksBetweenPages() throws Exception {
        String unit = createUnit("b1", "Unidad");
        String lesson = createLesson(unit, "Lección");
        String p1 = createPage(lesson, "Primera");
        String p2 = createPage(lesson, "Segunda");
        createBlock(p2, "solo segunda");
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(0))
                .andExpect(jsonPath("$.pages[1].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[1].blocks[0].content.content[0].content[0].text").value("solo segunda"));
        assertEquals(0, blockRows(p1));
    }

    // ---- US3: reorder --------------------------------------------------------------------

    @Test
    void reorder_persistsAndIsVisibleToVisitors() throws Exception {
        String unit = createUnit("b1", "Unidad");
        String lesson = createLesson(unit, "Lección");
        String page = createPage(lesson, "Página");
        String a = createBlock(page, "A");
        String b = createBlock(page, "B");
        String c = createBlock(page, "C");
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page + "/blocks/layout").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + c + "\"],[\"" + a + "\"],[\"" + b + "\"]]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(c))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[2].id").value(b));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text").value("C"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.content[0].content[0].text").value("A"))
                .andExpect(jsonPath("$.pages[0].blocks[2].content.content[0].content[0].text").value("B"));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + a).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].position").value(2));
    }

    @Test
    void reorder_rejectsMismatchedMissingOrDuplicateIds() throws Exception {
        String page = firstPage();
        String a = createBlock(page, "A");
        String b = createBlock(page, "B");
        String url = "/api/v1/admin/lesson-pages/" + page + "/blocks/layout";
        for (String ids : new String[] {
                "[[\"" + a + "\"]]",
                "[[\"" + a + "\"],[\"" + a + "\"]]",
                "[[\"" + a + "\"],[\"" + b + "\"],[\"" + UUID.randomUUID() + "\"]]",
                "[[\"" + a + "\"],[\"" + UUID.randomUUID() + "\"]]"}) {
            mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"rows\":" + ids + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].id").value(a))
                .andExpect(jsonPath("$[1].id").value(b));
    }

    // ---- US4: cascade, lesson move, safety -----------------------------------------------

    @Test
    void deletingAPage_removesItsBlocks() throws Exception {
        String page = firstPage();
        createBlock(page, "uno");
        createBlock(page, "dos");
        assertEquals(2, blockRows(page));
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + page).with(admin)).andExpect(status().isNoContent());
        assertEquals(0, blockRows(page));
    }

    @Test
    void movingALesson_keepsItsPagesBlocks() throws Exception {
        String unit1 = createUnit("b1", "Unidad 1");
        String unit2 = createUnit("b2", "Unidad 2");
        String lesson = createLesson(unit1, "Lección");
        String page = createPage(lesson, "Página");
        createBlock(page, "sigue aquí");
        mvc.perform(put("/api/v1/admin/lessons/" + lesson + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + unit2 + "\"}"))
                .andExpect(status().isOk());
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.lesson.unitId").value(unit2))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text").value("sigue aquí"));
    }

    @Test
    void hostileContent_isNormalizedBeforeItIsStoredOrServed() throws Exception {
        String unit = createUnit("b1", "Unidad");
        String lesson = createLesson(unit, "Lección");
        String page = createPage(lesson, "Página");
        String hostile = "{\"type\":\"doc\",\"content\":["
                + "{\"type\":\"script\",\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"alert(1)\"}]}]},"
                + "{\"type\":\"heading\",\"attrs\":{\"level\":1},\"content\":[{\"type\":\"text\",\"text\":\"H\"}]},"
                + "{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"mal\",\"attrs\":{\"onclick\":\"x()\"},"
                + "\"marks\":[{\"type\":\"link\",\"attrs\":{\"href\":\"javascript:alert(1)\",\"onclick\":\"x\"}}]}]}]}";
        String created = mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(blockBody(hostile)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content.content[1].attrs.level").value(2))
                .andReturn().getResponse().getContentAsString();
        String stored = jdbc.queryForObject("SELECT content::text FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid",
                String.class, page);
        for (String s : new String[] {created, stored}) {
            org.junit.jupiter.api.Assertions.assertFalse(s.contains("javascript"), s);
            org.junit.jupiter.api.Assertions.assertFalse(s.contains("onclick"), s);
            org.junit.jupiter.api.Assertions.assertFalse(s.contains("script\""), s);
        }
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text").value("alert(1)"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[2].content[0].text").value("mal"));
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

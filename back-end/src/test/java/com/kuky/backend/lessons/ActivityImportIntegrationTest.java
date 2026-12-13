package com.kuky.backend.lessons;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import com.kuky.backend.lessons.service.ActivityImport;
import com.kuky.backend.lessons.service.ActivityImportInstructions;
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
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 090: importing an activity from a pasted JSON document. Runs in CI against Postgres. */
class ActivityImportIntegrationTest extends AbstractIntegrationTest {

    private static final ObjectMapper M = new ObjectMapper();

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

    private static String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    /** {lessonId, pageId} of a regular lesson whose page already holds one text block. */
    private String[] page() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción")));
        String page = id(create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", "")));
        create("/api/v1/admin/lesson-pages/" + page + "/blocks", "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\","
                + "\"content\":[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"Antes\"}]}]}}");
        return new String[] {lesson, page};
    }

    private static String request(String text) throws Exception {
        return M.writeValueAsString(Map.of("text", text));
    }

    private ResultActions importing(String page, String text) throws Exception {
        return mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/activity-import").with(admin)
                .contentType(MediaType.APPLICATION_JSON).content(request(text)));
    }

    private ResultActions checking(String page, String text) throws Exception {
        return mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/activity-import?dryRun=true").with(admin)
                .contentType(MediaType.APPLICATION_JSON).content(request(text)));
    }

    private int blockCount(String page) {
        return jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid",
                Integer.class, page);
    }

    private String pageStatus(String page) throws Exception {
        String pages = mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(pages, "$.status");
    }

    // ---- US1 -----------------------------------------------------------------------------------------

    @Test
    void importsMatching_afterTheExistingContent_linkedAndInTheDraft() throws Exception {
        String[] lp = page();
        String json = importing(lp[1], ActivityImportInstructions.example("matching"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].type").value("TEXT"))
                .andExpect(jsonPath("$[1].type").value("MATCHING"))
                .andExpect(jsonPath("$[1].row").value(2))
                .andReturn().getResponse().getContentAsString();
        assertEquals(1 + 9 + 1, blockCount(lp[1]));
        List<String> leftIds = JsonPath.read(json, "$[1].content.leftIds");
        assertEquals(4, leftIds.size());
        for (String left : leftIds) {
            List<String> linked = JsonPath.read(json, "$[?(@.id=='" + left + "')].activityRole");
            assertEquals(List.of("LEFT"), linked);
        }
        assertTrue(List.of("DRAFT", "CHANGED").contains(pageStatus(lp[1])));
        Integer published = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_published_blocks WHERE lesson_page_id = ?::uuid", Integer.class, lp[1]);
        assertEquals(0, published);
    }

    @Test
    void sameTextTwice_twoIndependentCopies() throws Exception {
        String page = page()[1];
        importing(page, ActivityImportInstructions.example("question")).andExpect(status().isCreated());
        importing(page, ActivityImportInstructions.example("question")).andExpect(status().isCreated())
                .andExpect(jsonPath("$[?(@.type=='ACTIVITY')]", hasSize(2)));
        assertEquals(1 + 2 * 5, blockCount(page));
    }

    @Test
    void explicitRowsAreHonoured() throws Exception {
        String page = page()[1];
        importing(page, ActivityImportInstructions.example("multi-blank")).andExpect(status().isCreated())
                .andExpect(jsonPath("$[1].type").value("MULTI_BLANK"))
                .andExpect(jsonPath("$[2].type").value("TEXT"))
                .andExpect(jsonPath("$[3].type").value("TEXT_INPUT"))
                .andExpect(jsonPath("$[4].type").value("TEXT"))
                .andExpect(jsonPath("$[2].row").value(3))
                .andExpect(jsonPath("$[4].row").value(3))
                .andExpect(jsonPath("$[5].row").value(4));
    }

    // ---- US2 -----------------------------------------------------------------------------------------

    @Test
    void invalidDocument_422WithProblems_andNothingChanges() throws Exception {
        String page = page()[1];
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin))
                .andExpect(status().isOk());
        String bad = "{\"version\":1,\"kind\":\"QUESTION\",\"blocks\":[{\"id\":\"a\",\"type\":\"BUTTON\",\"label\":\""
                + "x".repeat(41) + "\"},{\"id\":\"b\",\"type\":\"BUTTON\",\"label\":\"No\"}],\"answers\":[\"a\",\"b\",\"zz\"]}";
        importing(page, bad).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("ACTIVITY_IMPORT_INVALID"))
                .andExpect(jsonPath("$.problems", hasSize(3)))
                .andExpect(jsonPath("$.problems[?(@.path=='answers[2]')]", hasSize(1)));
        assertEquals(1, blockCount(page));
        assertEquals("PUBLISHED", pageStatus(page));
    }

    @Test
    void existingBlockIdsCannotBeReached() throws Exception {
        String page = page()[1];
        String existing = jdbc.queryForObject(
                "SELECT id::text FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid", String.class, page);
        String doc = "{\"version\":1,\"kind\":\"QUESTION\",\"blocks\":[{\"id\":\"a\",\"type\":\"BUTTON\",\"label\":\"Sí\"}],"
                + "\"answers\":[\"a\",\"" + existing + "\"],\"correct\":\"a\"}";
        importing(page, doc).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.problems[?(@.path=='answers[1]')].message",
                        org.hamcrest.Matchers.hasItem(containsString("no es un bloque del documento"))));
        assertEquals(1, blockCount(page));
    }

    @Test
    void theoryPage_refused() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Teoría", "Descripción")));
        String theory = id(create("/api/v1/admin/units/" + unit + "/lessons",
                "{\"title\":\"T\",\"description\":\"D\",\"kind\":\"THEORY\"}"));
        String page = JsonPath.read(mvc.perform(get("/api/v1/admin/lessons/" + theory + "/pages").with(admin))
                .andReturn().getResponse().getContentAsString(), "$[0].id");
        importing(page, ActivityImportInstructions.example("question"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        checking(page, ActivityImportInstructions.example("question")).andExpect(status().isOk())
                .andExpect(jsonPath("$.problems[0].path").value("$"));
        assertEquals(0, blockCount(page));
    }

    @Test
    void blockLimit_refusedAndNothingCreated() throws Exception {
        String page = page()[1];
        for (int i = 0; i < 95 - 1; i++) {
            create("/api/v1/admin/lesson-pages/" + page + "/blocks",
                    "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}");
        }
        assertEquals(95, blockCount(page));
        String matching = ActivityImportInstructions.example("matching"); // 10 blocks
        importing(page, matching).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
        assertEquals(95, blockCount(page));
        checking(page, matching).andExpect(status().isOk())
                .andExpect(jsonPath("$.problems[0].path").value("$"))
                .andExpect(jsonPath("$.blockCount").value(10));
    }

    @Test
    void dryRun_writesNothing() throws Exception {
        String page = page()[1];
        checking(page, ActivityImportInstructions.example("classify")).andExpect(status().isOk())
                .andExpect(jsonPath("$.problems", hasSize(0)))
                .andExpect(jsonPath("$.blockCount").value(1 + 2 + 2 + 6));
        checking(page, "no es json").andExpect(status().isOk())
                .andExpect(jsonPath("$.problems[0].path", containsString("línea")))
                .andExpect(jsonPath("$.blockCount").value(0));
        assertEquals(1, blockCount(page));
    }

    @Test
    void blankOrUnknownPage() throws Exception {
        String page = page()[1];
        importing(page, "  ").andExpect(status().isBadRequest());
        importing("00000000-0000-0000-0000-000000000001", ActivityImportInstructions.example("sort"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/activity-import").with(student)
                        .contentType(MediaType.APPLICATION_JSON).content(request("{}")))
                .andExpect(status().isForbidden());
    }

    // ---- US4 -----------------------------------------------------------------------------------------

    @Test
    void instructions_plainText_adminOnly() throws Exception {
        mvc.perform(get("/api/v1/admin/activity-import/instructions").with(admin))
                .andExpect(status().isOk())
                .andExpect(content().contentTypeCompatibleWith(MediaType.TEXT_PLAIN))
                .andExpect(content().string(not(containsString("{{"))))
                .andExpect(content().string(containsString(ActivityImport.FORMAT)));
        mvc.perform(get("/api/v1/admin/activity-import/instructions").with(student))
                .andExpect(status().isForbidden());
    }

    @Test
    void everyExample_importsAndIsPlayableForLearners() throws Exception {
        for (String name : ActivityImportInstructions.EXAMPLES) {
            clean();
            String[] lp = page();
            String json = importing(lp[1], ActivityImportInstructions.example(name))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
            String type = JsonPath.read(json, "$[1].type");
            PagePublishing.publishAll(mvc, admin, jdbc);
            String lesson = mvc.perform(get("/api/v1/lessons/" + lp[0])).andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsString();
            List<Object> shown = JsonPath.read(lesson, "$.pages[0].blocks[?(@.type=='" + type + "')]");
            assertEquals(1, shown.size(), name + " is not playable for learners");
        }
    }
}

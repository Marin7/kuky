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

/** Spec 089: the FIND_ERRORS lesson block — linked items marked wrong or correct. Runs in CI against Postgres. */
class FindErrorsBlockIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lessons"); // cascades to lesson_pages and lesson_page_blocks
        jdbc.update("DELETE FROM units");
    }

    private static final String DRAFT = "{\"prompt\":\"\",\"explanation\":\"\",\"items\":[]}";
    private static final String UUID_NONE = "00000000-0000-0000-0000-000000000001";

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private int unitCount; // unit titles are unique per course

    private String[] firstPage() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Unidad " + (++unitCount), "Descripción")));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción")));
        String page = id(create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", "")));
        return new String[] {lesson, page};
    }

    private String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private String button(String page, String label) throws Exception {
        return id(create(blocksUrl(page), "{\"type\":\"BUTTON\",\"content\":{\"label\":\"" + label
                + "\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
    }

    private static String ids(String... ids) {
        return "[\"" + String.join("\",\"", ids) + "\"]";
    }

    private static String item(String id, boolean wrong, String correction) {
        return "{\"id\":\"" + id + "\",\"wrong\":" + wrong + ",\"correction\":\"" + correction + "\"}";
    }

    private static String content(String... items) {
        return "{\"prompt\":\"Encuentra los errores\",\"explanation\":\"Bien.\",\"items\":["
                + String.join(",", items) + "]}";
    }

    private static String activity(String content) {
        return "{\"type\":\"FIND_ERRORS\",\"content\":" + content + "}";
    }

    /** "Yo tiene veinte año": tiene (→ tengo) and año are the errors. */
    private String[] playable(String page) throws Exception {
        String a = button(page, "Yo");
        String b = button(page, "tiene");
        String c = button(page, "veinte");
        String d = button(page, "año");
        String block = id(create(blocksUrl(page), activity(content(
                item(a, false, ""), item(b, true, "tengo"), item(c, false, ""), item(d, true, "")))));
        return new String[] {block, a, b, c, d};
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    private void updateExpecting(String block, String content, int status) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content + "}"))
                .andExpect(status().is(status));
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void draftIsAllowed_andLinkedBlocksCarryTheirRole() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        String free = button(page, "libre");
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[2] + "')].activityId").value(p[0]))
                .andExpect(jsonPath("$[?(@.id=='" + p[2] + "')].activityRole").value("FIND_ITEM"))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.items.length()").value(4))
                .andExpect(jsonPath("$[?(@.id=='" + free + "')].activityId").isEmpty());
        String draft = id(create(blocksUrl(page), activity(DRAFT)));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + draft).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(item(free, true, "x")) + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.items[0].id").value(free))
                .andExpect(jsonPath("$.content.items[0].correction").value("x"));
    }

    @Test
    void links_mustBeButtonTextOrImageOfThisPage_unlinkedElsewhere_andValid() throws Exception {
        String page = firstPage()[1];
        String[] first = playable(page);
        String box = id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        String free = button(page, "uno");
        String elsewhere = button(firstPage()[1], "fuera");
        String other = id(create(blocksUrl(page), activity(DRAFT)));
        for (String bad : new String[] {box, first[1], elsewhere, UUID_NONE}) {
            updateExpecting(other, content(item(free, false, ""), item(bad, true, "")), 422);
        }
        // a correction only on an error; `wrong` must be a boolean
        updateExpecting(other, content(item(free, false, "x")), 422);
        updateExpecting(other, "{\"items\":[{\"id\":\"" + free + "\",\"wrong\":\"yes\"}]}", 422);
        // a block of this activity cannot be linked by a sort activity either
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"SORT\",\"content\":{\"prompt\":\"\",\"explanation\":\"\","
                                + "\"itemIds\":" + ids(first[2]) + "}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void overTwentyItems_isFull() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), activity(DRAFT)));
        String[] items = new String[21];
        for (int i = 0; i < 21; i++) {
            items[i] = item(button(page, "b" + i), false, "");
        }
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content(items) + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
    }

    @Test
    void insideAGroup_orOnATheoryLesson_isRefused() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FIND_ERRORS\",\"parentId\":\"" + group + "\",\"content\":" + DRAFT + "}"))
                .andExpect(status().isUnprocessableEntity());
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Teoría", "Descripción")));
        String theory = id(create("/api/v1/admin/units/" + unit + "/lessons",
                "{\"title\":\"T\",\"description\":\"D\",\"kind\":\"THEORY\"}"));
        String theoryPage = JsonPath.read(mvc.perform(get("/api/v1/admin/lessons/" + theory + "/pages").with(admin))
                .andReturn().getResponse().getContentAsString(), "$[0].id");
        mvc.perform(post(blocksUrl(theoryPage)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(activity(DRAFT)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deletingALinkedBlockOrItsGroup_dropsIt_andDeletingTheActivityKeepsTheBlocks() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[2]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.items.length()").value(3));
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String child = id(create(blocksUrl(page), "{\"type\":\"BUTTON\",\"parentId\":\"" + group
                + "\",\"content\":{\"label\":\"x\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
        updateExpecting(p[0], content(item(p[1], false, ""), item(p[3], false, ""), item(p[4], true, ""),
                item(child, true, "y")), 200);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + group).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.items.length()").value(3));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[0]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin)).andExpect(jsonPath("$.length()").value(3));
    }

    // ---- US2: learner -------------------------------------------------------------------

    @Test
    void publicLesson_hidesTheAnswer_andTagsTheItemsInPlace() throws Exception {
        String[] lp = firstPage();
        String[] p = playable(lp[1]);
        publishAll();
        String json = mvc.perform(get("/api/v1/lessons/" + lp[0])).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertFalse(json.contains("\"items\""));
        assertFalse(json.contains("\"wrong\""));
        assertFalse(json.contains("tengo"));
        assertFalse(json.contains("Bien."));
        List<Integer> count = JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.errorCount");
        assertEquals(List.of(2), count);
        List<String> itemIds = JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.itemIds[*]");
        assertEquals(List.of(p[1], p[2], p[3], p[4]), itemIds);
        List<String> tagged = JsonPath.read(json, "$.pages[0].blocks[?(@.activityRole=='FIND_ITEM')].id");
        assertEquals(List.of(p[1], p[2], p[3], p[4]), tagged);
    }

    @Test
    void check_reportsOnlyTheMarkedBlocks_andErrors() throws Exception {
        String[] p = playable(firstPage()[1]);
        String wrong = check(p[0], "{\"selected\":" + ids(p[2], p[1]) + "}");
        assertFalse((Boolean) JsonPath.read(wrong, "$.correct"));
        assertEquals(List.of(true, false), JsonPath.read(wrong, "$.results"));
        assertFalse(wrong.contains("Bien."));
        assertFalse(wrong.contains("tengo"));
        assertFalse(wrong.contains(p[4]));
        String right = check(p[0], "{\"selected\":" + ids(p[4], p[2]) + "}");
        assertTrue((Boolean) JsonPath.read(right, "$.correct"));
        assertEquals("Bien.", JsonPath.read(right, "$.explanation"));
        assertEquals("tengo", JsonPath.read(right, "$.corrections['" + p[2] + "']"));
        assertFalse(right.contains("\"" + p[4] + "\":"));
        for (String bad : new String[] {ids(p[2]), ids(p[2], p[2]), ids(p[2], UUID_NONE)}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"selected\":" + bad + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + UUID_NONE + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"selected\":[]}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void sameLabel_isJudgedByIdentity() throws Exception {
        String page = firstPage()[1];
        String ella = button(page, "Ella");
        String es1 = button(page, "es");
        String es2 = button(page, "es");
        String block = id(create(blocksUrl(page), activity(content(
                item(ella, false, ""), item(es1, false, ""), item(es2, true, "está")))));
        assertFalse((Boolean) JsonPath.read(check(block, "{\"selected\":" + ids(es1) + "}"), "$.correct"));
        assertTrue((Boolean) JsonPath.read(check(block, "{\"selected\":" + ids(es2) + "}"), "$.correct"));
    }

    @Test
    void reveal_givesTheErrorsCorrectionsAndExplanation() throws Exception {
        String[] p = playable(firstPage()[1]);
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/reveal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.errorIds[0]").value(p[2]))
                .andExpect(jsonPath("$.errorIds[1]").value(p[4]))
                .andExpect(jsonPath("$.corrections['" + p[2] + "']").value("tengo"))
                .andExpect(jsonPath("$.explanation").value("Bien."));
    }

    @Test
    void draftChangesStayUnpublished() throws Exception {
        String[] p = playable(firstPage()[1]);
        publishAll();
        // The teacher marks "veinte" as an error too, but does not publish: visitors still play the old version.
        updateExpecting(p[0], content(item(p[1], false, ""), item(p[2], true, "tengo"), item(p[3], true, ""),
                item(p[4], true, "")), 200);
        String res = mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"selected\":" + ids(p[2], p[4]) + "}"))
                .andReturn().getResponse().getContentAsString();
        assertTrue((Boolean) JsonPath.read(res, "$.correct"));
    }

    @Test
    void nonPlayableActivity_isHidden_andItsBlocksStayPlain() throws Exception {
        String[] lp = firstPage();
        String a = button(lp[1], "uno");
        String b = button(lp[1], "dos");
        String block = id(create(blocksUrl(lp[1]), activity(content(item(a, false, ""), item(b, false, "")))));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + block + "')]").isEmpty())
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + a + "')].activityId").isEmpty());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"selected\":[]}"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/reveal")).andExpect(status().isNotFound());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

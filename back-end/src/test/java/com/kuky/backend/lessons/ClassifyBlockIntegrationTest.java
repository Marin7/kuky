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

/** Spec 087: the CLASSIFY lesson block — linked items dragged into linked category groups. Runs in CI against Postgres. */
class ClassifyBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static final String DRAFT = "{\"prompt\":\"\",\"explanation\":\"\",\"categoryIds\":[],\"items\":[]}";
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

    private String childButton(String page, String group, String label) throws Exception {
        return id(create(blocksUrl(page), "{\"type\":\"BUTTON\",\"parentId\":\"" + group
                + "\",\"content\":{\"label\":\"" + label + "\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
    }

    private String group(String page) throws Exception {
        return id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
    }

    private static String ids(String... ids) {
        return ids.length == 0 ? "[]" : "[\"" + String.join("\",\"", ids) + "\"]";
    }

    /** Items as (id, categoryId-or-null) pairs. */
    private static String content(String categories, String... pairs) {
        StringBuilder items = new StringBuilder("[");
        for (int i = 0; i < pairs.length; i += 2) {
            if (i > 0) {
                items.append(',');
            }
            items.append("{\"id\":\"").append(pairs[i]).append("\",\"categoryId\":")
                    .append(pairs[i + 1] == null ? "null" : "\"" + pairs[i + 1] + "\"").append('}');
        }
        items.append(']');
        return "{\"prompt\":\"Clasifica\",\"explanation\":\"Bien.\",\"categoryIds\":" + categories
                + ",\"items\":" + items + "}";
    }

    private static String classify(String content) {
        return "{\"type\":\"CLASSIFY\",\"content\":" + content + "}";
    }

    private String update(String block, String content) throws Exception {
        return mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content + "}"))
                .andReturn().getResponse().getContentAsString();
    }

    /**
     * Groups "masc" (with a heading button) and "fem" (empty), then buttons libro, mesa, perro, casa at the
     * top level, then the activity. Returns {activity, masc, fem, libro, mesa, perro, casa}.
     */
    private String[] playable(String page) throws Exception {
        String masc = group(page);
        childButton(page, masc, "Masculino");
        String fem = group(page);
        String libro = button(page, "libro");
        String mesa = button(page, "mesa");
        String perro = button(page, "perro");
        String casa = button(page, "casa");
        String block = id(create(blocksUrl(page), classify(content(ids(masc, fem),
                libro, masc, mesa, fem, perro, masc, casa, fem))));
        return new String[] {block, masc, fem, libro, mesa, perro, casa};
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    private String lessonJson(String lesson) throws Exception {
        return mvc.perform(get("/api/v1/lessons/" + lesson)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
    }

    private String adminBlocks(String page) throws Exception {
        return mvc.perform(get(blocksUrl(page)).with(admin)).andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void draftIsAllowed_andLinkedGroupsAndBlocksCarryTheirRole() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[1] + "')].activityId").value(p[0]))
                .andExpect(jsonPath("$[?(@.id=='" + p[1] + "')].activityRole").value("CATEGORY"))
                .andExpect(jsonPath("$[?(@.id=='" + p[3] + "')].activityRole").value("CLASSIFY_ITEM"))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.items.length()").value(4));
        String draft = id(create(blocksUrl(page), classify(DRAFT)));
        assertFalse(draft.isEmpty());
    }

    @Test
    void links_mustBeGroupsAndButtonTextImageOfThisPage_unlinkedElsewhere() throws Exception {
        String page = firstPage()[1];
        String[] first = playable(page);
        String box = id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        String g1 = group(page);
        String g2 = group(page);
        String free = button(page, "uno");
        String elsewhere = button(firstPage()[1], "fuera");
        String other = id(create(blocksUrl(page), classify(DRAFT)));
        // bad categories: a text box, a button, a group of another activity, unknown
        for (String bad : new String[] {box, free, first[1], UUID_NONE}) {
            mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + other).with(admin)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + content(ids(g1, bad)) + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        // bad items: a text box, a group, an item of another activity, a block of another page
        for (String bad : new String[] {box, g2, first[3], elsewhere}) {
            mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + other).with(admin)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + content(ids(g1, g2), free, g1, bad, null) + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
    }

    @Test
    void limits_areActivityFull() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), classify(DRAFT)));
        String[] seven = new String[7];
        for (int i = 0; i < 7; i++) {
            seven[i] = group(page);
        }
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content(ids(seven)) + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
        String[] eleven = new String[22];
        for (int i = 0; i < 11; i++) {
            eleven[2 * i] = button(page, "b" + i);
            eleven[2 * i + 1] = null;
        }
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(ids(), eleven) + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
    }

    @Test
    void insideAGroup_orOnATheoryLesson_isRefused() throws Exception {
        String page = firstPage()[1];
        String g = group(page);
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"CLASSIFY\",\"parentId\":\"" + g + "\",\"content\":" + DRAFT + "}"))
                .andExpect(status().isUnprocessableEntity());
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Teoría", "Descripción")));
        String theory = id(create("/api/v1/admin/units/" + unit + "/lessons",
                "{\"title\":\"T\",\"description\":\"D\",\"kind\":\"THEORY\"}"));
        String theoryPage = JsonPath.read(mvc.perform(get("/api/v1/admin/lessons/" + theory + "/pages").with(admin))
                .andReturn().getResponse().getContentAsString(), "$[0].id");
        mvc.perform(post(blocksUrl(theoryPage)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(classify(DRAFT)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void unlinkingACategory_leavesItsItemsUnassigned() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        String json = update(p[0], content(ids(p[1]), p[3], p[1], p[4], p[2], p[5], p[1], p[6], p[2]));
        List<Object> categories = JsonPath.read(json, "$.content.categoryIds");
        assertEquals(1, categories.size());
        List<Object> unassigned = JsonPath.read(json, "$.content.items[?(@.categoryId == null)].id");
        assertEquals(List.of(p[4], p[6]), unassigned);
    }

    @Test
    void deletingOrUngroupingACategory_andDeletingItems_cleanUpTheActivity() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        // an item inside a third group, which is then deleted with its child
        String pool = group(page);
        String child = childButton(page, pool, "gato");
        update(p[0], content(ids(p[1], p[2]), p[3], p[1], p[4], p[2], p[5], p[1], p[6], p[2], child, p[1]));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + pool).with(admin)).andExpect(status().isNoContent());
        String after = adminBlocks(page);
        assertEquals(List.of(4), JsonPath.read(after, "$[?(@.id=='" + p[0] + "')].content.items.length()"));
        // ungroup "fem": it leaves the categories, its items stay linked but unassigned
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + p[2] + "/ungroup").with(admin))
                .andExpect(status().isOk());
        after = adminBlocks(page);
        assertEquals(List.of(List.of(p[1])),
                JsonPath.read(after, "$[?(@.id=='" + p[0] + "')].content.categoryIds"));
        assertEquals(List.of(p[4], p[6]),
                JsonPath.read(after, "$[?(@.id=='" + p[0] + "')].content.items[?(@.categoryId == null)].id"));
        // delete "masc" (group with a heading): it leaves the categories
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[1]).with(admin)).andExpect(status().isNoContent());
        after = adminBlocks(page);
        assertEquals(List.of(List.of()), JsonPath.read(after, "$[?(@.id=='" + p[0] + "')].content.categoryIds"));
        // delete an item
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[3]).with(admin)).andExpect(status().isNoContent());
        after = adminBlocks(page);
        assertEquals(List.of(3), JsonPath.read(after, "$[?(@.id=='" + p[0] + "')].content.items.length()"));
        // deleting the activity keeps the blocks
        int before = ((List<?>) JsonPath.read(after, "$")).size();
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[0]).with(admin)).andExpect(status().isNoContent());
        assertEquals(before - 1, ((List<?>) JsonPath.read(adminBlocks(page), "$")).size());
    }

    // ---- US2: learner -------------------------------------------------------------------

    @Test
    void publicLesson_hidesTheAnswer_andTagsCategoriesAndItems() throws Exception {
        String[] lp = firstPage();
        String[] p = playable(lp[1]);
        publishAll();
        String json = lessonJson(lp[0]);
        assertFalse(json.contains("\"items\""));
        assertFalse(json.contains("Bien."));
        assertEquals(List.of(List.of(p[1], p[2])),
                JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.categoryIds"));
        assertEquals(List.of(List.of(p[3], p[4], p[5], p[6])),
                JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.itemIds"));
        // the empty category group is present and tagged
        assertEquals(List.of("CATEGORY"), JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[2] + "')].activityRole"));
        assertEquals(List.of(p[0]), JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[1] + "')].activityId"));
        List<String> items = JsonPath.read(json, "$.pages[0].blocks[?(@.activityRole=='CLASSIFY_ITEM')].id");
        assertEquals(List.of(p[3], p[4], p[5], p[6]), items);
    }

    @Test
    void check_rightWrongAndErrors() throws Exception {
        String[] p = playable(firstPage()[1]);
        String right = check(p[0], "{\"assignments\":" + ids(p[1], p[2], p[1], p[2]) + "}");
        assertTrue((Boolean) JsonPath.read(right, "$.correct"));
        assertTrue(right.contains("Bien."));
        String wrong = check(p[0], "{\"assignments\":" + ids(p[2], p[2], p[1], p[1]) + "}");
        assertFalse((Boolean) JsonPath.read(wrong, "$.correct"));
        assertFalse(wrong.contains("Bien."));
        assertEquals(List.of(false, true, true, false), JsonPath.read(wrong, "$.results"));
        for (String bad : new String[] {ids(p[1], p[2]), ids(p[1], p[2], p[1], UUID_NONE), "null"}) {
            mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/check")
                            .contentType(MediaType.APPLICATION_JSON).content("{\"assignments\":" + bad + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        mvc.perform(post("/api/v1/lesson-page-blocks/" + UUID_NONE + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"assignments\":[]}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void reveal_givesTheCategoriesAndExplanation() throws Exception {
        String[] p = playable(firstPage()[1]);
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/reveal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.assignments[0]").value(p[1]))
                .andExpect(jsonPath("$.assignments[1]").value(p[2]))
                .andExpect(jsonPath("$.assignments.length()").value(4))
                .andExpect(jsonPath("$.explanation").value("Bien."));
    }

    @Test
    void nonPlayableActivity_isHidden_andItsBlocksStayPlain() throws Exception {
        String[] lp = firstPage();
        String g1 = group(lp[1]);
        String g2 = group(lp[1]);
        String a = button(lp[1], "uno");
        String b = button(lp[1], "dos");
        // b unassigned → not playable
        String block = id(create(blocksUrl(lp[1]), classify(content(ids(g1, g2), a, g1, b, null))));
        publishAll();
        String json = lessonJson(lp[0]);
        assertEquals(List.of(), JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + block + "')]"));
        assertEquals(List.of(), JsonPath.read(json, "$.pages[0].blocks[?(@.activityRole)]"));
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"assignments\":" + ids(g1, g2) + "}"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/reveal")).andExpect(status().isNotFound());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

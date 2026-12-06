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

class MatchingBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static final String DRAFT =
            "{\"prompt\":\"\",\"explanation\":\"\",\"leftIds\":[],\"rightIds\":[],\"pairs\":[]}";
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
        return id(create(blocksUrl(page), "{\"type\":\"BUTTON\",\"content\":{\"label\":\"" + label
                + "\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
    }

    private String text(String page, String word) throws Exception {
        return id(create(blocksUrl(page), "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":["
                + "{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"" + word + "\"}]}]}}"));
    }

    private static String ids(String... ids) {
        return "[\"" + String.join("\",\"", ids) + "\"]";
    }

    private static String pair(String l, String r) {
        return "{\"leftId\":\"" + l + "\",\"rightId\":\"" + r + "\"}";
    }

    private static String content(String left, String right, String pairs) {
        return "{\"prompt\":\"Une\",\"explanation\":\"Bien.\",\"leftIds\":" + left + ",\"rightIds\":" + right
                + ",\"pairs\":[" + pairs + "]}";
    }

    private static String matching(String content) {
        return "{\"type\":\"MATCHING\",\"content\":" + content + "}";
    }

    /** Two buttons (left), a text block and a button (right, plus a distractor text): hola→hello, adiós→bye. */
    private String[] playable(String page) throws Exception {
        String l1 = button(page, "hola");
        String l2 = button(page, "adiós");
        String r1 = text(page, "hello");
        String r2 = button(page, "bye");
        String r3 = text(page, "cat");
        String block = id(create(blocksUrl(page), matching(content(ids(l1, l2), ids(r1, r2, r3),
                pair(l1, r1) + "," + pair(l2, r2)))));
        return new String[] {block, l1, l2, r1, r2, r3};
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void draftIsAllowed_andLinkedBlocksCarryTheirRole() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[1] + "')].activityId").value(p[0]))
                .andExpect(jsonPath("$[?(@.id=='" + p[1] + "')].activityRole").value("LEFT"))
                .andExpect(jsonPath("$[?(@.id=='" + p[3] + "')].activityRole").value("RIGHT"))
                .andExpect(jsonPath("$[?(@.id=='" + p[5] + "')].activityRole").value("RIGHT"));
        String draft = id(create(blocksUrl(page), matching(DRAFT)));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + draft).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + DRAFT + "}"))
                .andExpect(status().isOk());
    }

    @Test
    void links_mustBeButtonTextOrImage_unlinkedElsewhere_notOnBothSides_withConsistentPairs() throws Exception {
        String page = firstPage()[1];
        String[] first = playable(page);
        String box = id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        String free1 = button(page, "uno");
        String free2 = text(page, "one");
        String other = id(create(blocksUrl(page), matching(DRAFT)));
        String url = "/api/v1/admin/lesson-page-blocks/" + other;
        // text box, an id used by another activity and an unknown id are refused
        for (String bad : new String[] {box, first[1], first[3], UUID_NONE}) {
            mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + content(ids(bad), ids(free2), "") + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        // same block on both sides
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(ids(free1), ids(free1), "") + "}"))
                .andExpect(status().isUnprocessableEntity());
        // one right item for two left items
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(ids(free1, free2), ids(first[5]),
                                pair(free1, first[5]) + "," + pair(free2, first[5])) + "}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(ids(free1), ids(free2), pair(free1, free2)) + "}"))
                .andExpect(status().isOk());
    }

    @Test
    void overTenItemsPerSide_isFull() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), matching(DRAFT)));
        String[] eleven = new String[11];
        for (int i = 0; i < 11; i++) {
            eleven[i] = button(page, "b" + i);
        }
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(ids(eleven), "[]", "") + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
    }

    @Test
    void deletingALinkedBlock_dropsItAndItsPair_andDeletingTheActivityKeepsTheBlocks() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[3]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.rightIds.length()").value(2))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.pairs.length()").value(1));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[0]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin)).andExpect(jsonPath("$.length()").value(4));
    }

    @Test
    void create_insideAGroup_isRefused() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"MATCHING\",\"parentId\":\"" + group + "\",\"content\":" + DRAFT + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    // ---- US2: visitor -------------------------------------------------------------------

    @Test
    void publicLesson_hasNoPairsOrExplanation_andTagsTheLinkedBlocks() throws Exception {
        String[] lp = firstPage();
        String[] p = playable(lp[1]);
        publishAll();
        String json = mvc.perform(get("/api/v1/lessons/" + lp[0])).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        assertFalse(json.contains("\"pairs\""));
        assertFalse(json.contains("Bien."));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.leftIds.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.rightIds.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + p[1] + "')].activityRole").value("LEFT"))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + p[5] + "')].activityRole").value("RIGHT"));
    }

    @Test
    void check_rightWrongAndErrors() throws Exception {
        String[] p = playable(firstPage()[1]);
        String right = check(p[0], "{\"pairs\":[\"" + p[3] + "\",\"" + p[4] + "\"]}");
        assertTrue((Boolean) JsonPath.read(right, "$.correct"));
        assertTrue(right.contains("Bien."));
        String wrong = check(p[0], "{\"pairs\":[\"" + p[5] + "\",\"" + p[4] + "\"]}");
        assertFalse((Boolean) JsonPath.read(wrong, "$.correct"));
        assertFalse(wrong.contains("Bien."));
        assertFalse((Boolean) JsonPath.read(wrong, "$.results[0]"));
        assertTrue((Boolean) JsonPath.read(wrong, "$.results[1]"));
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pairs\":[\"" + p[3] + "\"]}"))
                .andExpect(status().isUnprocessableEntity());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + UUID_NONE + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pairs\":[]}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void reveal_givesThePairsAndExplanation() throws Exception {
        String[] p = playable(firstPage()[1]);
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/reveal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pairs[0]").value(p[3]))
                .andExpect(jsonPath("$.pairs[1]").value(p[4]))
                .andExpect(jsonPath("$.explanation").value("Bien."));
    }

    @Test
    void nonPlayableActivity_isHidden_andCannotBeCheckedOrRevealed() throws Exception {
        String[] lp = firstPage();
        String l1 = button(lp[1], "a");
        String l2 = button(lp[1], "b");
        String r1 = button(lp[1], "c");
        String block = id(create(blocksUrl(lp[1]), matching(content(ids(l1, l2), ids(r1), pair(l1, r1)))));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + block + "')]").isEmpty())
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + l1 + "')].activityId").isEmpty());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"pairs\":[null,null]}"))
                .andExpect(status().isNotFound());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/reveal")).andExpect(status().isNotFound());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

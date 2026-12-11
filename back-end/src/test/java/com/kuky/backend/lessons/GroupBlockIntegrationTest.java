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

/** Group blocks (spec 068). Runs in CI against Postgres. */
class GroupBlockIntegrationTest extends AbstractIntegrationTest {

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

    private String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private String textBlock(String page, String text, String parent) throws Exception {
        String doc = "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\",\"content\":"
                + "[{\"type\":\"text\",\"text\":\"" + text + "\"}]}]}";
        String parentJson = parent == null ? "" : ",\"parentId\":\"" + parent + "\"";
        return create(blocksUrl(page), "{\"type\":\"TEXT\",\"content\":" + doc + parentJson + "}");
    }

    private String group(String page) throws Exception {
        return create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}");
    }

    /** Returns {lesson, page}. */
    private String[] lessonAndPage() throws Exception {
        String unit = create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción"));
        String lesson = create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción"));
        String page = create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", ""));
        return new String[] {lesson, page};
    }

    private static String ids(String... ids) {
        StringBuilder sb = new StringBuilder("[");
        for (int i = 0; i < ids.length; i++) {
            sb.append(i == 0 ? "" : ",").append("\"").append(ids[i]).append("\"");
        }
        return sb.append("]").toString();
    }

    private void layout(String page, String json, int expectedStatus) throws Exception {
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().is(expectedStatus));
    }

    @Test
    void group_isOwnRow_withEmptyChildren() throws Exception {
        String page = lessonAndPage()[1];
        String a = textBlock(page, "A", null);
        String g = group(page);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].id").value(a))
                .andExpect(jsonPath("$[0].children").doesNotExist())
                .andExpect(jsonPath("$[1].id").value(g))
                .andExpect(jsonPath("$[1].type").value("GROUP"))
                .andExpect(jsonPath("$[1].row").value(2))
                .andExpect(jsonPath("$[1].children.length()").value(0));
    }

    @Test
    void children_appendInOrder_eleventhIsGroupFull() throws Exception {
        String page = lessonAndPage()[1];
        String g = group(page);
        String c1 = textBlock(page, "1", g);
        String c2 = textBlock(page, "2", g);
        for (int i = 3; i <= 10; i++) {
            textBlock(page, "" + i, g);
        }
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"x\"},\"parentId\":\"" + g + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("GROUP_FULL"));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].children.length()").value(10))
                .andExpect(jsonPath("$[0].children[0].id").value(c1))
                .andExpect(jsonPath("$[0].children[1].id").value(c2))
                .andExpect(jsonPath("$[0].children[1].position").value(2));
    }

    @Test
    void invalidParents_areRefused() throws Exception {
        String[] lp = lessonAndPage();
        String page = lp[1];
        String other = create("/api/v1/admin/lessons/" + lp[0] + "/pages", body("Otra", ""));
        String a = textBlock(page, "A", null);
        String g = group(page);
        String otherGroup = group(other);
        // parent is not a group
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"content\":{},\"parentId\":\"" + a + "\"}"))
                .andExpect(status().isUnprocessableEntity());
        // parent is a group of another page
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"content\":{},\"parentId\":\"" + otherGroup + "\"}"))
                .andExpect(status().isUnprocessableEntity());
        // a group inside a group
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"GROUP\",\"content\":{},\"parentId\":\"" + g + "\"}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void layout_movesIntoOutOfAndBetweenGroups_andReorders() throws Exception {
        String page = lessonAndPage()[1];
        String a = textBlock(page, "A", null);
        String b = textBlock(page, "B", null);
        String g1 = group(page);
        String g2 = group(page);
        // a, b into g1 (b first); g2 stays empty
        layout(page, "{\"rows\":[" + ids(g1) + "," + ids(g2) + "],\"groups\":{\"" + g1 + "\":" + "[" + ids(b, a) + "]}}", 200);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].children[0].id").value(b))
                .andExpect(jsonPath("$[0].children[0].row").value(1))
                .andExpect(jsonPath("$[0].children[1].id").value(a))
                .andExpect(jsonPath("$[0].children[1].row").value(1));
        // a between groups, b out to the top level beside g2
        layout(page, "{\"rows\":[" + ids(g1) + "," + ids(g2, b) + "],\"groups\":{\"" + g2 + "\":[" + ids(a) + "]}}", 200);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(3))
                .andExpect(jsonPath("$[0].children.length()").value(0))
                .andExpect(jsonPath("$[1].id").value(g2))
                .andExpect(jsonPath("$[1].row").value(2))
                .andExpect(jsonPath("$[1].children[0].id").value(a))
                .andExpect(jsonPath("$[2].id").value(b))
                .andExpect(jsonPath("$[2].row").value(2));
    }

    @Test
    void invalidLayouts_changeNothing() throws Exception {
        String page = lessonAndPage()[1];
        String a = textBlock(page, "A", null);
        String g = group(page);
        String g2 = group(page);
        // missing block a
        layout(page, "{\"rows\":[" + ids(g) + "," + ids(g2) + "]}", 422);
        // group nested in a group
        layout(page, "{\"rows\":[" + ids(g) + "," + ids(a) + "],\"groups\":{\"" + g + "\":[" + ids(g2) + "]}}", 422);
        // children under a non-group
        layout(page, "{\"rows\":[" + ids(g) + "," + ids(g2) + "," + ids(a) + "],\"groups\":{\"" + a + "\":[]}}", 422);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].id").value(a))
                .andExpect(jsonPath("$[1].id").value(g))
                .andExpect(jsonPath("$[2].id").value(g2));
    }

    @Test
    void groupRowOfSix_isAccepted_rowOfSeven_isRefused() throws Exception {
        String page = lessonAndPage()[1];
        String g = group(page);
        String[] t = new String[7];
        for (int i = 0; i < 7; i++) {
            t[i] = textBlock(page, "T" + i, null);
        }
        layout(page, "{\"rows\":[" + ids(g) + "],\"groups\":{\"" + g + "\":["
                + ids(t[0], t[1], t[2], t[3], t[4], t[5]) + "," + ids(t[6]) + "]}}", 200);
        layout(page, "{\"rows\":[" + ids(g) + "],\"groups\":{\"" + g + "\":[" + ids(t) + "]}}", 422);
    }

    @Test
    void layoutWithElevenChildren_isGroupFull() throws Exception {
        String page = lessonAndPage()[1];
        String g = group(page);
        String[] t = new String[11];
        StringBuilder childRows = new StringBuilder();
        for (int i = 0; i < 11; i++) {
            t[i] = textBlock(page, "T" + i, null);
            childRows.append(i == 0 ? "" : ",").append(ids(t[i]));
        }
        layout(page, "{\"rows\":[" + ids(g) + "],\"groups\":{\"" + g + "\":[" + childRows + "]}}", 409);
        mvc.perform(get(blocksUrl(page)).with(admin)).andExpect(jsonPath("$.length()").value(12));
    }

    @Test
    void ungroup_promotesChildrenAsRowsInOrderAtTheGroupsPlace() throws Exception {
        String page = lessonAndPage()[1];
        String first = textBlock(page, "first", null);
        String g = group(page);
        String last = textBlock(page, "last", null);
        String c1 = textBlock(page, "1", g);
        String c2 = textBlock(page, "2", g);
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + g + "/ungroup").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].id").value(first))
                .andExpect(jsonPath("$[1].id").value(c1))
                .andExpect(jsonPath("$[1].row").value(2))
                .andExpect(jsonPath("$[2].id").value(c2))
                .andExpect(jsonPath("$[2].row").value(3))
                .andExpect(jsonPath("$[3].id").value(last))
                .andExpect(jsonPath("$[3].row").value(4))
                .andExpect(jsonPath("$[1].children").doesNotExist());
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + first + "/ungroup").with(admin))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deleteGroup_deletesChildren_deleteChild_compacts() throws Exception {
        String page = lessonAndPage()[1];
        String g = group(page);
        String c1 = textBlock(page, "1", g);
        String c2 = textBlock(page, "2", g);
        String c3 = textBlock(page, "3", g);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + c1).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].children.length()").value(2))
                .andExpect(jsonPath("$[0].children[0].id").value(c2))
                .andExpect(jsonPath("$[0].children[0].position").value(1))
                .andExpect(jsonPath("$[0].children[1].id").value(c3));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + g).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin)).andExpect(jsonPath("$.length()").value(0));
        Integer left = jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid",
                Integer.class, page);
        org.junit.jupiter.api.Assertions.assertEquals(0, left);
    }

    @Test
    void pageLimit_countsGroupsAndChildren() throws Exception {
        String page = lessonAndPage()[1];
        String g = group(page);
        for (int i = 0; i < 10; i++) {
            textBlock(page, "c" + i, g);
        }
        for (int i = 0; i < 89; i++) {
            textBlock(page, "t" + i, null);
        }
        // 1 group + 10 children + 89 = 100
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"content\":{}}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
    }

    @Test
    void publicView_nestsChildren_andLegacyBlocksHaveNone() throws Exception {
        String[] lp = lessonAndPage();
        String a = textBlock(lp[1], "A", null);
        String g = group(lp[1]);
        String c1 = textBlock(lp[1], "1", g);
        String c2 = create(blocksUrl(lp[1]),
                "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"Tu respuesta\"},\"parentId\":\"" + g + "\"}");
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].id").value(a))
                .andExpect(jsonPath("$.pages[0].blocks[0].children").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[1].type").value("GROUP"))
                .andExpect(jsonPath("$.pages[0].blocks[1].row").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[1].children[0].id").value(c1))
                .andExpect(jsonPath("$.pages[0].blocks[1].children[1].id").value(c2))
                .andExpect(jsonPath("$.pages[0].blocks[1].children[1].content.label").value("Tu respuesta"));
    }

    @Test
    void nonTeachers_areRefused() throws Exception {
        String page = lessonAndPage()[1];
        String g = group(page);
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"GROUP\",\"content\":{}}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + g + "/ungroup").with(student))
                .andExpect(status().isForbidden());
        mvc.perform(put(blocksUrl(page) + "/layout").with(student).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[" + ids(g) + "]}"))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/lesson-page-blocks/" + g + "/ungroup"))
                .andExpect(status().isUnauthorized());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

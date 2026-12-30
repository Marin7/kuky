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

import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 075: a DRAG_DROP_LINKED activity links existing BUTTON items and TEXT_INPUT targets. */
class LinkedDragDropBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private static String q(String id) {
        return "\"" + id + "\"";
    }

    private static String target(String id, String... accepted) {
        List<String> a = new ArrayList<>();
        for (String s : accepted) {
            a.add(q(s));
        }
        return "{\"id\":" + q(id) + ",\"acceptedIds\":[" + String.join(",", a) + "]}";
    }

    private static String content(List<String> items, String... targets) {
        List<String> i = new ArrayList<>();
        for (String s : items) {
            i.add(q(s));
        }
        return "{\"prompt\":\"Arrastra\",\"explanation\":\"porque\",\"itemIds\":[" + String.join(",", i)
                + "],\"targets\":[" + String.join(",", targets) + "]}";
    }

    private static String activityBody(String content) {
        return "{\"type\":\"DRAG_DROP_LINKED\",\"content\":" + content + "}";
    }

    private static String buttonBody(String label, String parent) {
        return "{\"type\":\"BUTTON\",\"parentId\":" + (parent == null ? "null" : q(parent))
                + ",\"content\":{\"label\":\"" + label + "\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}";
    }

    private static String textInputBody(String label, String parent) {
        return "{\"type\":\"TEXT_INPUT\",\"parentId\":" + (parent == null ? "null" : q(parent))
                + ",\"content\":{\"label\":\"" + label + "\"}}";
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
        return id(create(blocksUrl(page), buttonBody(label, null)));
    }

    private String box(String page, String label) throws Exception {
        return id(create(blocksUrl(page), textInputBody(label, null)));
    }

    private void refuses(String page, String json, int expected) throws Exception {
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().is(expected));
    }

    private void putContent(String activity, String content, int expected) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + activity).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content + "}"))
                .andExpect(status().is(expected));
    }

    private int blockRows(String page) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid", Integer.class, page);
        return n == null ? 0 : n;
    }

    /** Ids: items el/la/los, targets t1 (accepts el) and t2 (accepts la, los), plus the activity. */
    private record Setup(String act, String el, String la, String los, String t1, String t2) {}

    private Setup playable(String page) throws Exception {
        String el = button(page, "el");
        String la = button(page, "la");
        String los = button(page, "los");
        String t1 = box(page, "1");
        String t2 = box(page, "2");
        String act = id(create(blocksUrl(page), activityBody(content(List.of(el, la, los),
                target(t1, el), target(t2, la, los)))));
        return new Setup(act, el, la, los, t1, t2);
    }

    private String check(String block, String json) throws Exception {
        publishAll();
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content(json))
                .andReturn().getResponse().getContentAsString();
    }

    // ---- Instant mode: every item is checked when it is placed ----------------------------

    @Test
    void instantActivity_answersPerTarget_andOthersDoNot() throws Exception {
        String page = firstPage()[1];
        Setup s = playable(page);
        String half = "{\"placements\":[" + q(s.el()) + ",null]}";
        assertFalse(check(s.act(), half).contains("results"));

        String on = content(List.of(s.el(), s.la(), s.los()), target(s.t1(), s.el()), target(s.t2(), s.la(), s.los()));
        putContent(s.act(), on.replaceFirst("\\{", "{\"instant\":true,"), 200);
        String answer = check(s.act(), half);
        assertEquals(List.of(true, false), JsonPath.read(answer, "$.results"));
        assertEquals(false, JsonPath.read(answer, "$.correct"));
        assertFalse(answer.contains("porque"));
        String full = check(s.act(), "{\"placements\":[" + q(s.el()) + "," + q(s.la()) + "]}");
        assertEquals(true, JsonPath.read(full, "$.correct"));
        assertEquals("porque", JsonPath.read(full, "$.explanation"));
    }

    // ---- US1: linking --------------------------------------------------------------------

    @Test
    void linkingExistingBlocks_keepsThemInTheLayout_andMarksThemInTheAdminView() throws Exception {
        String page = firstPage()[1];
        Setup s = playable(page);
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(6))
                .andExpect(jsonPath("$[0].activityId").value(s.act()))
                .andExpect(jsonPath("$[0].activityRole").value("ITEM"))
                .andExpect(jsonPath("$[3].activityRole").value("TARGET"))
                .andExpect(jsonPath("$[5].type").value("DRAG_DROP_LINKED"))
                .andExpect(jsonPath("$[5].content.targets.length()").value(2));
    }

    @Test
    void blocksInsideAGroup_canBeLinked() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String inGroup = id(create(blocksUrl(page), buttonBody("en grupo", group)));
        String boxInGroup = id(create(blocksUrl(page), textInputBody("hueco", group)));
        String other = button(page, "otro");
        String act = id(create(blocksUrl(page), activityBody(content(List.of(inGroup, other),
                target(boxInGroup, inGroup)))));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].children[0].activityId").value(act))
                .andExpect(jsonPath("$[0].children[1].activityRole").value("TARGET"));
    }

    @Test
    void anEmptyDraftIsAllowed_andNeverNests() throws Exception {
        String page = firstPage()[1];
        create(blocksUrl(page), activityBody(content(List.of())));
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        refuses(page, "{\"type\":\"DRAG_DROP_LINKED\",\"parentId\":" + q(group) + ",\"content\":"
                + content(List.of()) + "}", 422);
    }

    @Test
    void wrongTypesOrOtherPages_areRefused() throws Exception {
        String[] ids = firstPage();
        String page = ids[1];
        String el = button(page, "el");
        String la = button(page, "la");
        String t1 = box(page, "1");
        String text = id(create(blocksUrl(page), "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":"
                + "[{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"x\"}]}]}}"));
        String otherPage = id(create("/api/v1/admin/lessons/" + ids[0] + "/pages", body("Otra", "")));
        String foreign = button(otherPage, "ajeno");
        refuses(page, activityBody(content(List.of(el, t1))), 422); // a text box is not an item
        refuses(page, activityBody(content(List.of(el, la), target(el, el))), 422); // a button is not a target
        refuses(page, activityBody(content(List.of(el, text))), 422);
        refuses(page, activityBody(content(List.of(el, foreign))), 422);
        refuses(page, activityBody(content(List.of(el, la), target(text, el))), 422);
        refuses(page, activityBody(content(List.of(el, la), target(t1, foreign))), 422);
    }

    @Test
    void aBlockLinkedElsewhere_isRefused_acrossBothActivityKinds() throws Exception {
        String page = firstPage()[1];
        Setup s = playable(page);
        refuses(page, activityBody(content(List.of(s.el(), s.la()))), 422);
        refuses(page, activityBody(content(List.of(), target(s.t1()))), 422);
        refuses(page, "{\"type\":\"ACTIVITY\",\"content\":{\"prompt\":\"\",\"explanation\":\"\",\"answerIds\":["
                + q(s.el()) + "],\"correctButtonId\":null}}", 422);
        // and the other way round: a button used by a select-one activity cannot become an item
        String free = button(page, "libre");
        String free2 = button(page, "libre2");
        create(blocksUrl(page), "{\"type\":\"ACTIVITY\",\"content\":{\"prompt\":\"\",\"explanation\":\"\","
                + "\"answerIds\":[" + q(free) + "," + q(free2) + "],\"correctButtonId\":" + q(free) + "}}");
        refuses(page, activityBody(content(List.of(free, free2))), 422);
    }

    @Test
    void limitsAndAcceptedRules() throws Exception {
        String page = firstPage()[1];
        List<String> items = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            items.add(button(page, "b" + i));
        }
        refuses(page, activityBody(content(items)), 409);
        String t1 = box(page, "1");
        String act = id(create(blocksUrl(page), activityBody(content(items.subList(0, 3),
                target(t1, items.get(0))))));
        putContent(act, content(items.subList(0, 3), target(t1, items.get(5))), 422); // accepted ∉ items
        putContent(act, content(items.subList(0, 3), target(t1, items.get(1), items.get(2))), 200);
    }

    @Test
    void layoutMoves_neverChangeTheLinks_andTheActivityHoldsNothing() throws Exception {
        String page = firstPage()[1];
        Setup s = playable(page);
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[" + q(s.la()) + "," + q(s.los()) + "],[" + q(s.t1()) + "],["
                                + q(s.act()) + "],[" + q(group) + "]],\"groups\":{" + q(group) + ":[["
                                + q(s.el()) + "," + q(s.t2()) + "]]}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[4].children[0].activityId").value(s.act()))
                .andExpect(jsonPath("$[3].content.targets.length()").value(2));
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[" + q(s.la()) + "],[" + q(s.los()) + "],[" + q(s.t1()) + "],["
                                + q(s.act()) + "],[" + q(group) + "]],\"groups\":{" + q(group) + ":[["
                                + q(s.el()) + "],[" + q(s.t2()) + "],[" + q(s.act()) + "]]}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    // ---- US2: public view and check -------------------------------------------------------

    @Test
    void publicView_tagsLinkedBlocks_andNeverContainsAcceptedItemsOrExplanation() throws Exception {
        String[] ids = firstPage();
        Setup s = playable(ids[1]);
        String free = button(ids[1], "suelto");
        publishAll();
        String json = mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(7))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").value(s.act()))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityRole").value("ITEM"))
                .andExpect(jsonPath("$.pages[0].blocks[3].activityRole").value("TARGET"))
                .andExpect(jsonPath("$.pages[0].blocks[5].type").value("DRAG_DROP_LINKED"))
                .andExpect(jsonPath("$.pages[0].blocks[5].content.prompt").value("Arrastra"))
                .andExpect(jsonPath("$.pages[0].blocks[5].content.targetIds[0]").value(s.t1()))
                .andExpect(jsonPath("$.pages[0].blocks[5].content.targetIds[1]").value(s.t2()))
                .andExpect(jsonPath("$.pages[0].blocks[6].id").value(free))
                .andExpect(jsonPath("$.pages[0].blocks[6].activityId").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertFalse(json.contains("acceptedIds"), json);
        assertFalse(json.contains("itemIds"), json);
        assertFalse(json.contains("explanation"), json);
        assertFalse(json.contains("porque"), json);
    }

    @Test
    void publicView_hidesANonPlayableActivity_andLeavesItsBlocksInert() throws Exception {
        String[] ids = firstPage();
        String el = button(ids[1], "el");
        String la = button(ids[1], "la");
        String t1 = box(ids[1], "1");
        String act = id(create(blocksUrl(ids[1]), activityBody(content(List.of(el, la), target(t1)))));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist())
                .andExpect(jsonPath("$.pages[0].blocks[2].activityRole").doesNotExist());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + act + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"placements\":[\"" + el + "\"]}"))
                .andExpect(status().isNotFound());
        putContent(act, content(List.of(el, la), target(t1, el)), 200);
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(4))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityRole").value("ITEM"));
    }

    @Test
    void check_rightWrongAndErrors() throws Exception {
        String[] ids = firstPage();
        Setup s = playable(ids[1]);
        String right = check(s.act(), "{\"placements\":[" + q(s.el()) + "," + q(s.la()) + "]}");
        assertEquals(true, JsonPath.read(right, "$.correct"));
        assertEquals("porque", JsonPath.read(right, "$.explanation"));
        String alt = check(s.act(), "{\"placements\":[" + q(s.el()) + "," + q(s.los()) + "]}");
        assertEquals(true, JsonPath.read(alt, "$.correct"));
        String wrong = check(s.act(), "{\"placements\":[" + q(s.la()) + "," + q(s.el()) + "]}");
        assertEquals(false, JsonPath.read(wrong, "$.correct"));
        assertFalse(wrong.contains("explanation"), wrong);
        String empty = check(s.act(), "{\"placements\":[" + q(s.el()) + ",null]}");
        assertEquals(false, JsonPath.read(empty, "$.correct"));
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + s.act() + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"placements\":[" + q(s.el()) + "]}"))
                .andExpect(status().isUnprocessableEntity());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + s.act() + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnprocessableEntity());
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + s.act() + "/reveal"))
                .andExpect(status().isNotFound());
    }

    @Test
    void check_anItemSitsInOneTargetOnly() throws Exception {
        String[] ids = firstPage();
        String el = button(ids[1], "el");
        String la = button(ids[1], "la");
        String t1 = box(ids[1], "1");
        String t2 = box(ids[1], "2");
        String act = id(create(blocksUrl(ids[1]), activityBody(content(List.of(el, la),
                target(t1, el), target(t2, el, la)))));
        String twice = check(act, "{\"placements\":[" + q(el) + "," + q(el) + "]}");
        assertEquals(false, JsonPath.read(twice, "$.correct"));
        String ok = check(act, "{\"placements\":[" + q(el) + "," + q(la) + "]}");
        assertEquals(true, JsonPath.read(ok, "$.correct"));
    }

    // ---- US3: consistency ----------------------------------------------------------------

    @Test
    void deletingAnItem_unlinksIt_andRemovesItFromAcceptedLists() throws Exception {
        String page = firstPage()[1];
        Setup s = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + s.la()).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + s.act() + "')].content.itemIds.length()").value(2))
                .andExpect(jsonPath("$[?(@.id=='" + s.act() + "')].content.targets[1].acceptedIds.length()").value(1));
    }

    @Test
    void deletingATarget_removesItsEntry() throws Exception {
        String page = firstPage()[1];
        Setup s = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + s.t1()).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + s.act() + "')].content.targets.length()").value(1))
                .andExpect(jsonPath("$[?(@.id=='" + s.act() + "')].content.targets[0].id").value(s.t2()));
    }

    @Test
    void deletingAGroup_unlinksItsLinkedBlocks() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String inGroup = id(create(blocksUrl(page), buttonBody("en grupo", group)));
        String boxInGroup = id(create(blocksUrl(page), textInputBody("hueco", group)));
        String other = button(page, "otro");
        String third = button(page, "tercero");
        String act = id(create(blocksUrl(page), activityBody(content(List.of(inGroup, other, third),
                target(boxInGroup, inGroup, other)))));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + group).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + act + "')].content.itemIds.length()").value(2))
                .andExpect(jsonPath("$[?(@.id=='" + act + "')].content.targets.length()").value(0));
    }

    @Test
    void deletingTheActivity_keepsItsBlocks_asOrdinaryOnes() throws Exception {
        String[] ids = firstPage();
        Setup s = playable(ids[1]);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + s.act()).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(5, blockRows(ids[1]));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(5))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist());
    }

    @Test
    void deletingItemsUnderTwo_hidesTheActivityPublicly() throws Exception {
        String[] ids = firstPage();
        Setup s = playable(ids[1]);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + s.la()).with(admin));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + s.los()).with(admin));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[0].activityId").doesNotExist());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

package com.kuky.backend.lessons;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 086: the SORT lesson block — linked items reordered in place. Runs in CI against Postgres. */
class SortBlockIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lesson_audio");
    }

    private static final String DRAFT = "{\"prompt\":\"\",\"explanation\":\"\",\"itemIds\":[]}";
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

    private String text(String page, String word) throws Exception {
        return id(create(blocksUrl(page), "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":["
                + "{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"" + word + "\"}]}]}}"));
    }

    private static String ids(String... ids) {
        return "[\"" + String.join("\",\"", ids) + "\"]";
    }

    private static String content(String items) {
        return "{\"prompt\":\"Ordena\",\"explanation\":\"Bien.\",\"itemIds\":" + items + "}";
    }

    private static String sort(String content) {
        return "{\"type\":\"SORT\",\"content\":" + content + "}";
    }

    /** "Yo me llamo Ana": four buttons placed in the correct order, then the activity. */
    private String[] playable(String page) throws Exception {
        String a = button(page, "Yo");
        String b = button(page, "me");
        String c = button(page, "llamo");
        String d = button(page, "Ana");
        String block = id(create(blocksUrl(page), sort(content(ids(a, b, c, d)))));
        return new String[] {block, a, b, c, d};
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

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void draftIsAllowed_andLinkedBlocksCarryTheirRole() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        String t = text(page, "hola");
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[1] + "')].activityId").value(p[0]))
                .andExpect(jsonPath("$[?(@.id=='" + p[1] + "')].activityRole").value("SORT"))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.itemIds.length()").value(4))
                .andExpect(jsonPath("$[?(@.id=='" + t + "')].activityId").isEmpty());
        String draft = id(create(blocksUrl(page), sort(DRAFT)));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + draft).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content(ids(t)) + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.itemIds[0]").value(t));
    }

    @Test
    void links_mustBeButtonTextOrImageOfThisPage_unlinkedElsewhere() throws Exception {
        String page = firstPage()[1];
        String[] first = playable(page);
        String box = id(create(blocksUrl(page), "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"\"}}"));
        String free = button(page, "uno");
        String otherPage = firstPage()[1];
        String elsewhere = button(otherPage, "fuera");
        String other = id(create(blocksUrl(page), sort(DRAFT)));
        String url = "/api/v1/admin/lesson-page-blocks/" + other;
        for (String bad : new String[] {box, first[1], elsewhere, UUID_NONE}) {
            mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"content\":" + content(ids(free, bad)) + "}"))
                    .andExpect(status().isUnprocessableEntity());
        }
        // a block of this sort cannot be linked by a matching activity either
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"MATCHING\",\"content\":{\"prompt\":\"\",\"explanation\":\"\","
                                + "\"leftIds\":" + ids(first[2]) + ",\"rightIds\":[],\"pairs\":[]}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void overTenItems_isFull() throws Exception {
        String page = firstPage()[1];
        String block = id(create(blocksUrl(page), sort(DRAFT)));
        String[] eleven = new String[11];
        for (int i = 0; i < 11; i++) {
            eleven[i] = button(page, "b" + i);
        }
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content(ids(eleven)) + "}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ACTIVITY_FULL"));
    }

    @Test
    void insideAGroup_orOnATheoryLesson_isRefused() throws Exception {
        String page = firstPage()[1];
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"SORT\",\"parentId\":\"" + group + "\",\"content\":" + DRAFT + "}"))
                .andExpect(status().isUnprocessableEntity());
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Teoría", "Descripción")));
        String theory = id(create("/api/v1/admin/units/" + unit + "/lessons",
                "{\"title\":\"T\",\"description\":\"D\",\"kind\":\"THEORY\"}"));
        String theoryPage = JsonPath.read(mvc.perform(get("/api/v1/admin/lessons/" + theory + "/pages").with(admin))
                .andReturn().getResponse().getContentAsString(), "$[0].id");
        mvc.perform(post(blocksUrl(theoryPage)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(sort(DRAFT)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deletingALinkedBlockOrItsGroup_dropsIt_andDeletingTheActivityKeepsTheBlocks() throws Exception {
        String page = firstPage()[1];
        String[] p = playable(page);
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[2]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.itemIds.length()").value(3));
        String group = id(create(blocksUrl(page), "{\"type\":\"GROUP\",\"content\":{}}"));
        String child = id(create(blocksUrl(page), "{\"type\":\"BUTTON\",\"parentId\":\"" + group
                + "\",\"content\":{\"label\":\"x\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}"));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + p[0]).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":" + content(ids(p[1], p[3], p[4], child)) + "}"))
                .andExpect(status().isOk());
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + group).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + p[0] + "')].content.itemIds.length()").value(3));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + p[0]).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin)).andExpect(jsonPath("$.length()").value(3));
    }

    // ---- US2: learner -------------------------------------------------------------------

    @Test
    void publicLesson_hidesTheAnswer_andShufflesTheItemsAmongTheirOwnPlaces() throws Exception {
        String[] lp = firstPage();
        String[] p = playable(lp[1]);
        publishAll();
        for (int i = 0; i < 20; i++) {
            String json = lessonJson(lp[0]);
            assertFalse(json.contains("itemIds"));
            assertFalse(json.contains("Bien."));
            List<String> slotIds = JsonPath.read(json, "$.pages[0].blocks[?(@.id=='" + p[0] + "')].content.slotIds[*]");
            List<String> shownOrder = JsonPath.read(json,
                    "$.pages[0].blocks[?(@.activityRole=='SORT')].id");
            assertEquals(4, slotIds.size());
            // The places keep the page's rows; the blocks shown there follow slotIds and are never in order.
            assertEquals(slotIds, shownOrder);
            assertNotEquals(List.of(p[1], p[2], p[3], p[4]), shownOrder);
            List<Integer> rows = JsonPath.read(json, "$.pages[0].blocks[?(@.activityRole=='SORT')].row");
            assertEquals(List.of(1, 2, 3, 4), rows);
        }
    }

    @Test
    void arrowsReachTheVisitor() throws Exception {
        String[] lp = firstPage();
        String a = button(lp[1], "Yo");
        String b = button(lp[1], "me");
        String block = id(create(blocksUrl(lp[1]),
                sort("{\"prompt\":\"\",\"explanation\":\"\",\"itemIds\":" + ids(a, b) + ",\"arrows\":true}")));
        publishAll();
        List<Boolean> arrows = JsonPath.read(lessonJson(lp[0]),
                "$.pages[0].blocks[?(@.id=='" + block + "')].content.arrows");
        assertEquals(List.of(true), arrows);
    }

    @Test
    void check_rightWrongDuplicatesAndErrors() throws Exception {
        String[] p = playable(firstPage()[1]);
        String right = check(p[0], "{\"order\":" + ids(p[1], p[2], p[3], p[4]) + "}");
        assertTrue((Boolean) JsonPath.read(right, "$.correct"));
        assertTrue(right.contains("Bien."));
        String wrong = check(p[0], "{\"order\":" + ids(p[4], p[2], p[3], p[1]) + "}");
        assertFalse((Boolean) JsonPath.read(wrong, "$.correct"));
        assertFalse(wrong.contains("Bien."));
        assertEquals(List.of(false, true, true, false), JsonPath.read(wrong, "$.results"));
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"order\":" + ids(p[1], p[2]) + "}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + UUID_NONE + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"order\":[]}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void identicalWords_areInterchangeable() throws Exception {
        String page = firstPage()[1];
        String la1 = button(page, "la");
        String casa = button(page, "casa");
        String la2 = button(page, "la");
        String block = id(create(blocksUrl(page), sort(content(ids(la1, casa, la2)))));
        String swapped = check(block, "{\"order\":" + ids(la2, casa, la1) + "}");
        assertTrue((Boolean) JsonPath.read(swapped, "$.correct"));
    }

    @Test
    void reveal_givesTheOrderAndExplanation() throws Exception {
        String[] p = playable(firstPage()[1]);
        publishAll();
        mvc.perform(post("/api/v1/lesson-page-blocks/" + p[0] + "/reveal"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.order[0]").value(p[1]))
                .andExpect(jsonPath("$.order[3]").value(p[4]))
                .andExpect(jsonPath("$.explanation").value("Bien."));
    }

    @Test
    void nonPlayableActivity_isHidden_andItsBlocksStayPlain() throws Exception {
        String[] lp = firstPage();
        String a = button(lp[1], "la");
        String b = button(lp[1], "la");
        String block = id(create(blocksUrl(lp[1]), sort(content(ids(a, b)))));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lp[0]))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + block + "')]").isEmpty())
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + a + "')].activityId").isEmpty());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"order\":" + ids(a, b) + "}"))
                .andExpect(status().isNotFound());
        mvc.perform(post("/api/v1/lesson-page-blocks/" + block + "/reveal")).andExpect(status().isNotFound());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }

    /** Spec 097: three texts that read the same are told apart by what they sound like. */
    @Test
    void sameLookingTextsWithDifferentClipsHaveOneRightOrder() throws Exception {
        String page = firstPage()[1];
        String[] t = new String[3];
        for (int i = 0; i < 3; i++) {
            String clip = id(mvc.perform(multipart("/api/v1/admin/lesson-audio")
                            .file(new MockMultipartFile("file", i + ".mp3", "audio/mpeg", LessonAudioIntegrationTest.mp3(64)))
                            .with(admin))
                    .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
            t[i] = id(create(blocksUrl(page), "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":["
                    + "{\"type\":\"paragraph\",\"content\":[{\"type\":\"text\",\"text\":\"Escucha\"}]}],"
                    + "\"audioId\":\"" + clip + "\"}}"));
        }
        String block = id(create(blocksUrl(page), sort(content(ids(t)))));
        assertEquals(false, JsonPath.read(check(block, "{\"order\":" + ids(t[1], t[0], t[2]) + "}"), "$.correct"));
        assertEquals(true, JsonPath.read(check(block, "{\"order\":" + ids(t) + "}"), "$.correct"));
    }
}

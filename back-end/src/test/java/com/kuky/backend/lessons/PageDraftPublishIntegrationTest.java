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
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Spec 079: the teacher edits a page's draft; visitors only ever see (and are checked against) the
 * published version; publish copies the draft, discard restores the published version, and the
 * teacher-only preview shows the draft in the public shape.
 */
class PageDraftPublishIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lessons"); // cascades to pages and both block tables
        jdbc.update("DELETE FROM units");
        jdbc.update("DELETE FROM lesson_images");
    }

    // ---- helpers ---------------------------------------------------------------------------

    private static String q(String s) {
        return "\"" + s + "\"";
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private static String textBody(String text, String parent) {
        return "{\"type\":\"TEXT\",\"parentId\":" + (parent == null ? "null" : q(parent))
                + ",\"content\":" + textDoc(text) + "}";
    }

    private static String textDoc(String text) {
        return "{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
                + "\"content\":[{\"type\":\"text\",\"text\":\"" + text + "\"}]}]}";
    }

    private static String buttonBody(String label) {
        return "{\"type\":\"BUTTON\",\"content\":{\"label\":\"" + label + "\",\"color\":\"primary\",\"size\":\"MEDIUM\"}}";
    }

    private static String activityContent(String correct, String... answers) {
        return "{\"prompt\":\"¿Perro?\",\"explanation\":\"perro = dog\",\"answerIds\":["
                + (answers.length == 0 ? "" : q(String.join("\",\"", answers)))
                + "],\"correctButtonId\":" + (correct == null ? "null" : q(correct)) + "}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private String unit() throws Exception {
        return id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
    }

    private String lesson(String unit, String title) throws Exception {
        return id(create("/api/v1/admin/units/" + unit + "/lessons", body(title, "Descripción")));
    }

    private String page(String lesson, String title) throws Exception {
        return id(create("/api/v1/admin/lessons/" + lesson + "/pages", body(title, "")));
    }

    private String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private String block(String page, String json) throws Exception {
        return id(create(blocksUrl(page), json));
    }

    private void publish(String page) throws Exception {
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));
    }

    private void putContent(String block, String content) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content + "}"))
                .andExpect(status().isOk());
    }

    private void rename(String page, String title) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-pages/" + page).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "nueva")))
                .andExpect(status().isOk());
    }

    private String pageStatus(String page) throws Exception {
        return JsonPath.read(mvc.perform(get("/api/v1/admin/lesson-pages/" + page).with(admin))
                .andReturn().getResponse().getContentAsString(), "$.status");
    }

    private String checkButton(String activity, String button) throws Exception {
        return mvc.perform(post("/api/v1/lesson-page-blocks/" + activity + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"buttonId\":" + q(button) + "}"))
                .andReturn().getResponse().getContentAsString();
    }

    private int publishedRows(String page) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM lesson_page_published_blocks "
                + "WHERE lesson_page_id = ?::uuid", Integer.class, page);
        return n == null ? 0 : n;
    }

    /** {lesson, page, activity, perro, gato}: a published page with a playable activity (perro correct). */
    private String[] publishedActivityPage() throws Exception {
        String l = lesson(unit(), "Lección");
        String p = page(l, "Página");
        String perro = block(p, buttonBody("perro"));
        String gato = block(p, buttonBody("gato"));
        String act = block(p, "{\"type\":\"ACTIVITY\",\"content\":" + activityContent(perro, perro, gato) + "}");
        publish(p);
        return new String[] {l, p, act, perro, gato};
    }

    // ---- US1: edits stay in the draft until published -------------------------------------

    @Test
    void draftEdits_doNotReachVisitors_untilPublished() throws Exception {
        String l = lesson(unit(), "Lección");
        String p = page(l, "Original");
        String text = block(p, textBody("hola", null));
        publish(p);
        assertEquals("PUBLISHED", pageStatus(p));

        rename(p, "Cambiada");
        putContent(text, textDoc("adiós"));
        block(p, textBody("nuevo", null));
        assertEquals("CHANGED", pageStatus(p));
        mvc.perform(get("/api/v1/lessons/" + l))
                .andExpect(jsonPath("$.pages[0].title").value("Original"))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text").value("hola"));

        publish(p);
        mvc.perform(get("/api/v1/lessons/" + l))
                .andExpect(jsonPath("$.pages[0].title").value("Cambiada"))
                .andExpect(jsonPath("$.pages[0].description").value("nueva"))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text").value("adiós"));
    }

    @Test
    void check_usesThePublishedAnswerKey_untilTheNewOneIsPublished() throws Exception {
        String[] s = publishedActivityPage();
        String act = s[2];
        String perro = s[3];
        String gato = s[4];
        putContent(act, activityContent(gato, perro, gato)); // draft: gato is now right
        assertEquals(true, JsonPath.read(checkButton(act, perro), "$.correct"));
        assertEquals(false, JsonPath.read(checkButton(act, gato), "$.correct"));
        publish(s[1]);
        assertEquals(false, JsonPath.read(checkButton(act, perro), "$.correct"));
        assertEquals(true, JsonPath.read(checkButton(act, gato), "$.correct"));
    }

    @Test
    void anActivityThatExistsOnlyInTheDraft_isNotFoundForVisitors() throws Exception {
        String[] s = publishedActivityPage();
        String act2 = block(s[1], "{\"type\":\"ACTIVITY\",\"content\":{\"prompt\":\"\",\"explanation\":\"\","
                + "\"answerIds\":[],\"correctButtonId\":null}}");
        putContent(act2, "{\"prompt\":\"\",\"explanation\":\"\",\"answerIds\":[],\"correctButtonId\":null}");
        mvc.perform(post("/api/v1/lesson-page-blocks/" + act2 + "/check")
                        .contentType(MediaType.APPLICATION_JSON).content("{\"buttonId\":" + q(s[3]) + "}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_NOT_FOUND"));
        // the public lesson never carries the draft-only block either
        mvc.perform(get("/api/v1/lessons/" + s[0]))
                .andExpect(jsonPath("$.pages[0].blocks[?(@.id=='" + act2 + "')]").isEmpty());
    }

    @Test
    void publish_isIdempotent_andKeepsGroupsAndRows() throws Exception {
        String l = lesson(unit(), "Lección");
        String p = page(l, "Página");
        String group = block(p, "{\"type\":\"GROUP\",\"content\":{}}");
        block(p, textBody("dentro 1", group));
        block(p, textBody("dentro 2", group));
        publish(p);
        publish(p);
        assertEquals(3, publishedRows(p));
        mvc.perform(get("/api/v1/lessons/" + l))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("GROUP"))
                .andExpect(jsonPath("$.pages[0].blocks[0].children.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].children[1].row").value(2));
    }

    @Test
    void publishAndDiscard_areTeacherOnly() throws Exception {
        String p = page(lesson(unit(), "Lección"), "Página");
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/publish").with(student))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/discard").with(student))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/publish"))
                .andExpect(status().isUnauthorized());
        assertEquals("DRAFT", pageStatus(p));
    }

    // ---- US2: never-published pages do not exist for visitors ------------------------------

    @Test
    void aNewPage_isADraft_hiddenUntilPublished_thenShownInItsPosition() throws Exception {
        String l = lesson(unit(), "Lección");
        String p1 = page(l, "Uno");
        String p2 = page(l, "Dos");
        publish(p1);
        publish(p2);
        String p3 = page(l, "Nueva");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + p3).with(admin))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.publishedAt").doesNotExist());
        mvc.perform(put("/api/v1/admin/lessons/" + l + "/pages/order").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orderedIds\":[" + q(p1) + "," + q(p3) + "," + q(p2) + "]}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/lessons/" + l))
                .andExpect(jsonPath("$.pages.length()").value(2))
                .andExpect(jsonPath("$.pages[0].title").value("Uno"))
                .andExpect(jsonPath("$.pages[1].title").value("Dos"));
        publish(p3);
        mvc.perform(get("/api/v1/lessons/" + l))
                .andExpect(jsonPath("$.pages.length()").value(3))
                .andExpect(jsonPath("$.pages[1].title").value("Nueva"));
    }

    @Test
    void aLessonWithOnlyDraftPages_isEmpty_andSkippedAsTheNextLesson() throws Exception {
        String u = unit();
        String a = lesson(u, "A");
        String b = lesson(u, "B");
        String c = lesson(u, "C");
        publish(page(a, "A1"));
        page(b, "B1");
        publish(page(c, "C1"));
        mvc.perform(get("/api/v1/lessons/" + b)).andExpect(jsonPath("$.pages.length()").value(0));
        mvc.perform(get("/api/v1/lessons/" + a)).andExpect(jsonPath("$.lesson.nextLessonId").value(c));
    }

    @Test
    void aNewTheoryLessonsPage_isADraft() throws Exception {
        String l = id(create("/api/v1/admin/units/" + unit() + "/lessons",
                "{\"title\":\"Teoría\",\"description\":\"D\",\"kind\":\"THEORY\"}"));
        mvc.perform(get("/api/v1/admin/lessons/" + l + "/pages").with(admin))
                .andExpect(jsonPath("$[0].status").value("DRAFT"));
        mvc.perform(get("/api/v1/lessons/" + l)).andExpect(jsonPath("$.pages.length()").value(0));
    }

    @Test
    void deletingAPageWithUnpublishedChanges_removesBothVersionsAtOnce() throws Exception {
        String l = lesson(unit(), "Lección");
        String p = page(l, "Página");
        block(p, textBody("uno", null));
        publish(p);
        block(p, textBody("dos", null));
        mvc.perform(delete("/api/v1/admin/lesson-pages/" + p).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/lessons/" + l)).andExpect(jsonPath("$.pages.length()").value(0));
        assertEquals(0, publishedRows(p));
    }

    // ---- US4: discard --------------------------------------------------------------------

    @Test
    void discard_restoresThePublishedPageExactly() throws Exception {
        String[] s = publishedActivityPage();
        String p = s[1];
        String before = mvc.perform(get(blocksUrl(p)).with(admin)).andReturn().getResponse().getContentAsString();

        rename(p, "Cambiada");
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + s[4]).with(admin)).andExpect(status().isNoContent());
        block(p, textBody("extra", null));
        putContent(s[2], activityContent(s[3], s[3]));
        assertEquals("CHANGED", pageStatus(p));

        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/discard").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"))
                .andExpect(jsonPath("$.title").value("Página"));
        String after = mvc.perform(get(blocksUrl(p)).with(admin)).andReturn().getResponse().getContentAsString();
        assertEquals(before, after);
    }

    @Test
    void discard_ofANeverPublishedPage_is409() throws Exception {
        String p = page(lesson(unit(), "Lección"), "Página");
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/discard").with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_NOT_PUBLISHED"));
    }

    // ---- Vista previa --------------------------------------------------------------------

    @Test
    void preview_showsTheDraftInThePublicShape_withAdminContent() throws Exception {
        String[] s = publishedActivityPage();
        String p = s[1];
        rename(p, "Borrador nuevo");
        String unplayable = block(p, "{\"type\":\"ACTIVITY\",\"content\":{\"prompt\":\"\",\"explanation\":\"\","
                + "\"answerIds\":[],\"correctButtonId\":null}}");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + p + "/preview").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Borrador nuevo"))
                .andExpect(jsonPath("$.lessonId").value(s[0]))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + unplayable + "')]").isEmpty())
                .andExpect(jsonPath("$.blocks[?(@.id=='" + s[3] + "')].activityId").value(s[2]))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + s[2] + "')].content.correctButtonId").value(s[3]));
        assertEquals("CHANGED", pageStatus(p)); // previewing changes nothing
    }

    @Test
    void preview_linkedActivitiesCarryTheDerivedListsAndTheirKeys() throws Exception {
        String p = page(lesson(unit(), "Lección"), "Página");
        String el = block(p, buttonBody("el"));
        String la = block(p, buttonBody("la"));
        String box = block(p, "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"1\"}}");
        String blank = block(p, "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"2\"}}");
        String dnd = block(p, "{\"type\":\"DRAG_DROP_LINKED\",\"content\":{\"prompt\":\"Arrastra\",\"explanation\":\"\","
                + "\"itemIds\":[" + q(el) + "," + q(la) + "],\"targets\":[{\"id\":" + q(box)
                + ",\"acceptedIds\":[" + q(el) + "]}]}}");
        String multi = block(p, "{\"type\":\"MULTI_BLANK\",\"content\":{\"prompt\":\"Completa\",\"explanation\":\"\","
                + "\"blanks\":[{\"inputId\":" + q(blank) + ",\"acceptedAnswers\":[\"soy\"]}]}}");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + p + "/preview").with(admin))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + dnd + "')].content.targetIds[0]").value(box))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + dnd + "')].content.targets[0].acceptedIds[0]").value(el))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + multi + "')].content.blankIds[0]").value(blank))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + multi + "')].content.blanks[0].acceptedAnswers[0]")
                        .value("soy"))
                .andExpect(jsonPath("$.blocks[?(@.id=='" + box + "')].activityRole").value("TARGET"));
    }

    /** Spec 080: publish and discard copy a flip card's picture columns along with its content. */
    @Test
    void publishAndDiscard_copyFlipCardPictures() throws Exception {
        String l = lesson(unit(), "Lección");
        String p = page(l, "Página");
        String img = jdbc.queryForObject("INSERT INTO lesson_images (file_name, content_type, byte_size, data) "
                + "VALUES ('a.png', 'image/png', 3, '\\x010203'::bytea) RETURNING id::text", String.class);
        String card = block(p, "{\"type\":\"FLIP_CARD\",\"content\":{\"front\":{\"kind\":\"ICON\",\"icon\":\"star\"},"
                + "\"back\":{\"kind\":\"IMAGE\",\"imageId\":\"" + img + "\",\"alt\":\"gato\"}}}");
        publish(p);
        assertEquals(img, jdbc.queryForObject(
                "SELECT back_image_id::text FROM lesson_page_published_blocks WHERE id = ?::uuid", String.class, card));

        // the draft switches the back to text: visitors keep the picture until it is published
        putContent(card, "{\"front\":{\"kind\":\"ICON\",\"icon\":\"star\"},\"back\":{\"kind\":\"TEXT\",\"text\":\"gato\"}}");
        mvc.perform(get("/api/v1/lessons/" + l))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.back.kind").value("IMAGE"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.back.imageId").value(img));

        // discard restores the published picture in the draft
        mvc.perform(post("/api/v1/admin/lesson-pages/" + p + "/discard").with(admin)).andExpect(status().isOk());
        assertEquals(img, jdbc.queryForObject(
                "SELECT back_image_id::text FROM lesson_page_blocks WHERE id = ?::uuid", String.class, card));
        mvc.perform(get(blocksUrl(p)).with(admin))
                .andExpect(jsonPath("$[0].content.back.imageId").value(img));
    }

    @Test
    void preview_isTeacherOnly() throws Exception {
        String p = page(lesson(unit(), "Lección"), "Página");
        mvc.perform(get("/api/v1/admin/lesson-pages/" + p + "/preview").with(student))
                .andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/lesson-pages/" + p + "/preview"))
                .andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/lesson-pages/00000000-0000-0000-0000-000000000001/preview").with(admin))
                .andExpect(status().isNotFound());
    }
}

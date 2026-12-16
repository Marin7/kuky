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

class TextInputBlockIntegrationTest extends AbstractIntegrationTest {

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

    private static String inputBody(String label) {
        return "{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"" + label + "\"}}";
    }

    private static String textBody(String text) {
        return "{\"type\":\"TEXT\",\"content\":{\"type\":\"doc\",\"content\":[{\"type\":\"paragraph\","
                + "\"content\":[{\"type\":\"text\",\"text\":\"" + text + "\"}]}]}}";
    }

    private String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    /** Creates unit → lesson → page and returns {lessonId, pageId}. */
    private String[] firstPage() throws Exception {
        String unit = id(create("/api/v1/admin/courses/b1/units", body("Unidad", "Descripción")));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons", body("Lección", "Descripción")));
        String page = id(create("/api/v1/admin/lessons/" + lesson + "/pages", body("Página", "")));
        return new String[] {lesson, page};
    }

    private String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private int blockRows(String page) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = ?::uuid", Integer.class, page);
        return n == null ? 0 : n;
    }

    // ---- US1: teacher authoring ----------------------------------------------------------

    @Test
    void create_appendsNormalizedInput_asItsOwnRow() throws Exception {
        String page = firstPage()[1];
        create(blocksUrl(page), textBody("antes"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(inputBody("  Tu respuesta  ")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("TEXT_INPUT"))
                .andExpect(jsonPath("$.position").value(2))
                .andExpect(jsonPath("$.row").value(2))
                .andExpect(jsonPath("$.content.label").value("Tu respuesta"));
    }

    @Test
    void create_acceptsEmptyLabel() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(inputBody("")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content.label").value(""));
    }

    @Test
    void update_replacesLabel_andKeepsPosition() throws Exception {
        String page = firstPage()[1];
        String input = id(create(blocksUrl(page), inputBody("Antes")));
        create(blocksUrl(page), textBody("después"));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + input).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"label\":\"Después\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.content.label").value("Después"));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].content.label").value("Después"));
    }

    @Test
    void overLongLabel_isRefused_andNothingChanges() throws Exception {
        String page = firstPage()[1];
        String input = id(create(blocksUrl(page), inputBody("Ok")));
        String tooLong = "a".repeat(101);
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(inputBody(tooLong)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + input).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"label\":\"" + tooLong + "\"}}"))
                .andExpect(status().isUnprocessableEntity());
        assertEquals(1, blockRows(page));
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$[0].content.label").value("Ok"));
    }

    @Test
    void imageIdOnATextInput_isRefused() throws Exception {
        String page = firstPage()[1];
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"imageId\":\"" + java.util.UUID.randomUUID()
                                + "\",\"content\":{\"label\":\"x\"}}"))
                .andExpect(status().isUnprocessableEntity());
        assertEquals(0, blockRows(page));
    }

    @Test
    void textInputsCountTowardTheBlockLimit() throws Exception {
        String page = firstPage()[1];
        for (int i = 0; i < 99; i++) {
            create(blocksUrl(page), textBody("t" + i));
        }
        create(blocksUrl(page), inputBody("Último"));
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(inputBody("Extra")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
        assertEquals(100, blockRows(page));
    }

    @Test
    void layout_placesInputBesideText_keepingContent() throws Exception {
        String page = firstPage()[1];
        String a = id(create(blocksUrl(page), textBody("uno")));
        String b = id(create(blocksUrl(page), inputBody("Ir")));
        mvc.perform(put(blocksUrl(page) + "/layout").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rows\":[[\"" + b + "\",\"" + a + "\"]]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].type").value("TEXT_INPUT"))
                .andExpect(jsonPath("$[0].row").value(1))
                .andExpect(jsonPath("$[0].content.label").value("Ir"))
                .andExpect(jsonPath("$[1].type").value("TEXT"))
                .andExpect(jsonPath("$[1].row").value(1));
    }

    @Test
    void delete_compactsPositions() throws Exception {
        String page = firstPage()[1];
        create(blocksUrl(page), textBody("uno"));
        String input = id(create(blocksUrl(page), inputBody("Ir")));
        create(blocksUrl(page), textBody("tres"));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + input).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get(blocksUrl(page)).with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].position").value(1))
                .andExpect(jsonPath("$[1].position").value(2))
                .andExpect(jsonPath("$[1].row").value(2))
                .andExpect(jsonPath("$[1].type").value("TEXT"));
    }

    @Test
    void nonTeachers_cannotManageTextInputs() throws Exception {
        String page = firstPage()[1];
        String input = id(create(blocksUrl(page), inputBody("Ir")));
        String one = "/api/v1/admin/lesson-page-blocks/" + input;
        String json = inputBody("Otro");
        String update = "{\"content\":{\"label\":\"Otro\"}}";
        String layout = "{\"rows\":[[\"" + input + "\"]]}";
        mvc.perform(post(blocksUrl(page)).with(student).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isForbidden());
        mvc.perform(put(one).with(student).contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isForbidden());
        mvc.perform(put(blocksUrl(page) + "/layout").with(student).contentType(MediaType.APPLICATION_JSON)
                        .content(layout))
                .andExpect(status().isForbidden());
        mvc.perform(delete(one).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(blocksUrl(page)).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isUnauthorized());
        mvc.perform(put(one).contentType(MediaType.APPLICATION_JSON).content(update))
                .andExpect(status().isUnauthorized());
        mvc.perform(put(blocksUrl(page) + "/layout").contentType(MediaType.APPLICATION_JSON).content(layout))
                .andExpect(status().isUnauthorized());
        mvc.perform(delete(one)).andExpect(status().isUnauthorized());
        assertEquals(1, blockRows(page));
    }

    // ---- US2: public view ----------------------------------------------------------------

    @Test
    void publicView_showsInputsInPosition_withoutAuthentication() throws Exception {
        String[] ids = firstPage();
        create(blocksUrl(ids[1]), textBody("antes"));
        String input = id(create(blocksUrl(ids[1]), inputBody("Tu respuesta")));
        create(blocksUrl(ids[1]), textBody("después"));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(3))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("TEXT"))
                .andExpect(jsonPath("$.pages[0].blocks[1].type").value("TEXT_INPUT"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.label").value("Tu respuesta"))
                .andExpect(jsonPath("$.pages[0].blocks[2].type").value("TEXT"));

        // The next public read shows the teacher's edit, never the old label.
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + input).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"label\":\"Escribe aquí\"}}"))
                .andExpect(status().isOk());
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.label").value("Escribe aquí"));
    }

    @Test
    void publicView_pageWithoutInputs_isUnchanged() throws Exception {
        String[] ids = firstPage();
        create(blocksUrl(ids[1]), textBody("solo texto"));
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + ids[0]))
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(1))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("TEXT"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.content[0].content[0].text")
                        .value("solo texto"));
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

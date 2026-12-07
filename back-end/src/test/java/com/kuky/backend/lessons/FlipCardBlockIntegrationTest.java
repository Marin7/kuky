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
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 080: FLIP_CARD blocks — authoring rules, pictures, groups, theory lessons and the public view. */
class FlipCardBlockIntegrationTest extends AbstractIntegrationTest {

    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};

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
        jdbc.update("DELETE FROM lessons"); // cascades to pages and both block tables
        jdbc.update("DELETE FROM units");
        jdbc.update("DELETE FROM lesson_images");
    }

    private static String id(String json) {
        return JsonPath.read(json, "$.id");
    }

    private String create(String url, String json) throws Exception {
        return mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(json))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private static String lessonBody(String title, String kind) {
        return "{\"title\":\"" + title + "\",\"description\":\"d\""
                + (kind == null ? "" : ",\"kind\":\"" + kind + "\"") + "}";
    }

    /** unit → lesson (of the given kind, null = regular) → its first page; returns {lessonId, pageId}. */
    private String[] page(String kind) throws Exception {
        String unit = id(create("/api/v1/admin/courses/a1/units", "{\"title\":\"U\",\"description\":\"d\"}"));
        String lesson = id(create("/api/v1/admin/units/" + unit + "/lessons", lessonBody("L", kind)));
        String page = "THEORY".equals(kind)
                ? jdbc.queryForObject("SELECT id::text FROM lesson_pages WHERE lesson_id = ?::uuid", String.class, lesson)
                : id(create("/api/v1/admin/lessons/" + lesson + "/pages", "{\"title\":\"P\",\"description\":\"\"}"));
        return new String[] {lesson, page};
    }

    private String upload() throws Exception {
        return id(mvc.perform(multipart("/api/v1/admin/lesson-images")
                        .file(new MockMultipartFile("file", "a.png", "application/octet-stream", PNG)).with(admin))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
    }

    private static String blocksUrl(String page) {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private static String textCard(String text, String parentId) {
        return "{\"type\":\"FLIP_CARD\",\"content\":{\"front\":{\"kind\":\"ICON\",\"icon\":\"star\",\"label\":\"¿Qué es?\"},"
                + "\"back\":{\"kind\":\"TEXT\",\"text\":\"" + text + "\"},\"color\":\"blue\",\"size\":\"SMALL\"}"
                + (parentId == null ? "" : ",\"parentId\":\"" + parentId + "\"") + "}";
    }

    private static String imageContent(String front, String back) {
        return "{\"front\":{\"kind\":\"IMAGE\",\"imageId\":\"" + front + "\",\"alt\":\"Un gato\",\"label\":\"\"},"
                + "\"back\":{\"kind\":\"IMAGE\",\"imageId\":\"" + back + "\",\"alt\":\"El gato\"},"
                + "\"color\":\"primary\",\"size\":\"LARGE\"}";
    }

    private void publish() throws Exception {
        PagePublishing.publishAll(mvc, admin, jdbc);
    }

    @Test
    void create_allowsAnEmptyBack_butEveryUpdateNeedsAComplete_card() throws Exception {
        String page = page(null)[1];
        String card = id(mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(textCard("", null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.type").value("FLIP_CARD"))
                .andExpect(jsonPath("$.content.front.icon").value("star"))
                .andExpect(jsonPath("$.content.back.text").value(""))
                .andReturn().getResponse().getContentAsString());
        String url = "/api/v1/admin/lesson-page-blocks/" + card;
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"front\":{\"kind\":\"ICON\"},\"back\":{\"kind\":\"TEXT\",\"text\":\"\"}}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"front\":{\"kind\":\"ICON\"},\"back\":{\"kind\":\"TEXT\",\"text\":\""
                                + "a".repeat(121) + "\"}}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"front\":{\"kind\":\"ICON\",\"icon\":\"book\"},"
                                + "\"back\":{\"kind\":\"TEXT\",\"text\":\"Un verbo\"}}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.front.icon").value("book"))
                .andExpect(jsonPath("$.content.back.text").value("Un verbo"))
                .andExpect(jsonPath("$.content.color").value("primary"))
                .andExpect(jsonPath("$.content.size").value("MEDIUM"));
    }

    @Test
    void topLevelImageId_isRefused_andUnknownPicturesAre404() throws Exception {
        String page = page(null)[1];
        String img = upload();
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FLIP_CARD\",\"imageId\":\"" + img + "\",\"content\":" + imageContent(img, img) + "}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FLIP_CARD\",\"content\":" + imageContent(img, UUID.randomUUID().toString()) + "}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_NOT_FOUND"));
        String card = id(create(blocksUrl(page), textCard("x", null)));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + card).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"imageId\":\"" + img + "\",\"content\":" + imageContent(img, img) + "}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void pictureCard_roundTripsImageIdsAndVersions_andSwitchingToTextClearsThePicture() throws Exception {
        String page = page(null)[1];
        String a = upload();
        String b = upload();
        String card = id(mvc.perform(post(blocksUrl(page)).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FLIP_CARD\",\"content\":" + imageContent(a, b) + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content.front.imageId").value(a))
                .andExpect(jsonPath("$.content.front.version").value(1))
                .andExpect(jsonPath("$.content.front.alt").value("Un gato"))
                .andExpect(jsonPath("$.content.back.imageId").value(b))
                .andReturn().getResponse().getContentAsString());
        assertEquals(b, jdbc.queryForObject("SELECT back_image_id::text FROM lesson_page_blocks WHERE id = ?::uuid",
                String.class, card));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + card).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"front\":{\"kind\":\"IMAGE\",\"imageId\":\"" + a + "\",\"alt\":\"\"},"
                                + "\"back\":{\"kind\":\"TEXT\",\"text\":\"el gato\"}}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.back.text").value("el gato"))
                .andExpect(jsonPath("$.content.back.imageId").doesNotExist());
        assertEquals(null, jdbc.queryForObject("SELECT back_image_id::text FROM lesson_page_blocks WHERE id = ?::uuid",
                String.class, card));
    }

    @Test
    void cardsGoInsideGroups_andOnTheoryLessons() throws Exception {
        String[] theory = page("THEORY");
        String group = id(create(blocksUrl(theory[1]), "{\"type\":\"GROUP\",\"content\":{}}"));
        create(blocksUrl(theory[1]), textCard("arriba", null));
        create(blocksUrl(theory[1]), textCard("dentro", group));
        publish();
        mvc.perform(get("/api/v1/lessons/" + theory[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("GROUP"))
                .andExpect(jsonPath("$.pages[0].blocks[0].children[0].type").value("FLIP_CARD"))
                .andExpect(jsonPath("$.pages[0].blocks[0].children[0].content.back.text").value("dentro"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.back.text").value("arriba"));
        // a theory page still refuses activities' building blocks
        mvc.perform(post(blocksUrl(theory[1])).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT_INPUT\",\"content\":{\"label\":\"x\"}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void publicView_showsCompleteCardsOnly_withTheirFullContent() throws Exception {
        String[] p = page(null);
        String group = id(create(blocksUrl(p[1]), "{\"type\":\"GROUP\",\"content\":{}}"));
        create(blocksUrl(p[1]), textCard("", group));      // incomplete, inside the group
        create(blocksUrl(p[1]), textCard("", null));       // incomplete, top level
        create(blocksUrl(p[1]), textCard("Un verbo", null));
        publish();
        mvc.perform(get("/api/v1/lessons/" + p[0]))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(2))
                .andExpect(jsonPath("$.pages[0].blocks[0].type").value("GROUP"))
                .andExpect(jsonPath("$.pages[0].blocks[0].children.length()").value(0))
                .andExpect(jsonPath("$.pages[0].blocks[1].type").value("FLIP_CARD"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.front.label").value("¿Qué es?"))
                .andExpect(jsonPath("$.pages[0].blocks[1].content.back.text").value("Un verbo"));
    }

    @Test
    void draftEditsStayHiddenUntilPublished() throws Exception {
        String[] p = page(null);
        String card = id(create(blocksUrl(p[1]), textCard("antes", null)));
        publish();
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + card).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"front\":{\"kind\":\"ICON\"},\"back\":{\"kind\":\"TEXT\",\"text\":\"después\"}}}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/lessons/" + p[0]))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.back.text").value("antes"));
        publish();
        mvc.perform(get("/api/v1/lessons/" + p[0]))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.back.text").value("después"));
    }
}

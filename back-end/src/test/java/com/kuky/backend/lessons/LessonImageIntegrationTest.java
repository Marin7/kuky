package com.kuky.backend.lessons;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.nio.charset.StandardCharsets;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LessonImageIntegrationTest extends AbstractIntegrationTest {

    private static final byte[] PNG = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2, 3};
    private static final byte[] JPEG = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 9, 9};
    private static final byte[] GIF = "GIF89a....".getBytes(StandardCharsets.US_ASCII);
    private static final byte[] WEBP = "RIFF\0\0\0\0WEBPVP8 ".getBytes(StandardCharsets.ISO_8859_1);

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
        jdbc.update("DELETE FROM lessons"); // cascades to pages and blocks
        jdbc.update("DELETE FROM units");
        jdbc.update("DELETE FROM lesson_images");
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private String createPage(String unitTitle, String lessonTitle, String pageTitle) throws Exception {
        String unit = JsonPath.read(mvc.perform(post("/api/v1/admin/courses/b1/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(unitTitle, "d")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        String lesson = JsonPath.read(mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(lessonTitle, "d")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        return JsonPath.read(mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(pageTitle, "")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String lessonOf(String page) {
        return jdbc.queryForObject("SELECT lesson_id::text FROM lesson_pages WHERE id = ?::uuid",
                String.class, page);
    }

    private String upload(byte[] data, String name) throws Exception {
        String json = mvc.perform(multipart("/api/v1/admin/lesson-images")
                        .file(new MockMultipartFile("file", name, "application/octet-stream", data)).with(admin))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String imageBlock(String page, String imageId, String alt, String caption) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"IMAGE\",\"imageId\":\"" + imageId + "\",\"content\":"
                                + "{\"alt\":\"" + alt + "\",\"caption\":\"" + caption + "\"}}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private int imageRows() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM lesson_images", Integer.class);
        return n == null ? 0 : n;
    }

    @Test
    void uploadAcceptsAllFourTypesAndListsNewestFirst() throws Exception {
        upload(PNG, "a.png");
        upload(JPEG, "b.jpg");
        upload(GIF, "c.gif");
        upload(WEBP, "d.webp");
        mvc.perform(get("/api/v1/admin/lesson-images").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.items[0].fileName").value("d.webp"))
                .andExpect(jsonPath("$.items[0].contentType").value("image/webp"))
                .andExpect(jsonPath("$.items[0].usageCount").value(0));
    }

    @Test
    void uploadRejectsFakeSvgEmptyAndOversizedFilesStoringNothing() throws Exception {
        byte[] fake = "just text".getBytes(StandardCharsets.UTF_8);
        byte[] svg = "<svg xmlns=\"http://www.w3.org/2000/svg\"/>".getBytes(StandardCharsets.UTF_8);
        byte[] big = new byte[5 * 1024 * 1024 + 1];
        System.arraycopy(PNG, 0, big, 0, PNG.length);
        for (byte[] bad : new byte[][]{fake, svg, new byte[0], big}) {
            mvc.perform(multipart("/api/v1/admin/lesson-images")
                            .file(new MockMultipartFile("file", "fake.jpg", "image/jpeg", bad)).with(admin))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("INVALID_LESSON_IMAGE"));
        }
        assertEquals(0, imageRows());
    }

    @Test
    void sameImageOnTwoPagesCountsUsagesAndReplaceBumpsVersionEverywhere() throws Exception {
        String p1 = createPage("U1", "L1", "P1");
        String p2 = createPage("U2", "L2", "P2");
        String img = upload(PNG, "a.png");
        imageBlock(p1, img, "", "");
        imageBlock(p2, img, "", "");
        mvc.perform(get("/api/v1/admin/lesson-images").with(admin))
                .andExpect(jsonPath("$.items[0].usageCount").value(2));

        mvc.perform(multipart("/api/v1/admin/lesson-images/" + img + "/file")
                        .file(new MockMultipartFile("file", "n.jpg", "image/jpeg", JPEG))
                        .with(r -> { r.setMethod("PUT"); return r; }).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.contentType").value("image/jpeg"));

        for (String p : new String[]{p1, p2}) {
            publishAll();
            mvc.perform(get("/api/v1/lessons/" + lessonOf(p)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.pages[0].blocks[0].type").value("IMAGE"))
                    .andExpect(jsonPath("$.pages[0].blocks[0].content.version").value(2));
        }
        mvc.perform(get("/api/v1/lesson-images/" + img + "/content"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "image/jpeg"));
    }

    @Test
    void deleteIsRefusedWhileUsedAndBlockRemovalKeepsTheImage() throws Exception {
        String page = createPage("U", "L", "P");
        String img = upload(PNG, "a.png");
        String block = imageBlock(page, img, "", "");
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_IN_USE"));
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + block).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(1, imageRows());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(0, imageRows());
        mvc.perform(get("/api/v1/lesson-images/" + img + "/content")).andExpect(status().isNotFound());
    }

    @Test
    void anImageUsedOnlyByThePublishedVersion_staysInUseUntilTheRemovalIsPublished() throws Exception {
        String page = createPage("U", "L", "P");
        String img = upload(PNG, "a.png");
        String block = imageBlock(page, img, "", "");
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin))
                .andExpect(status().isOk());
        // removed from the draft only: visitors still see it, so the library keeps it
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + block).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/lesson-images").with(admin))
                .andExpect(jsonPath("$.items[0].usageCount").value(1));
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_IN_USE"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("L › P")));
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin))
                .andExpect(status().isOk());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(0, imageRows());
    }

    @Test
    void imageBlocksShareLimitAndSwapKeepsPosition() throws Exception {
        String page = createPage("U", "L", "P");
        String a = upload(PNG, "a.png");
        String b = upload(JPEG, "b.jpg");
        String first = imageBlock(page, a, "", "");
        imageBlock(page, a, "", "");
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + first).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"imageId\":\"" + b + "\",\"content\":{\"alt\":\"x\",\"caption\":\"\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.content.imageId").value(b));
        for (int i = 2; i < 100; i++) imageBlock(page, a, "", "");
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"IMAGE\",\"imageId\":\"" + a + "\",\"content\":{}}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_PAGE_BLOCK_LIMIT_REACHED"));
    }

    @Test
    void altAndCaptionPersistAndAreValidated() throws Exception {
        String page = createPage("U", "L", "P");
        String img = upload(PNG, "a.png");
        String block = imageBlock(page, img, "Una bandera", "Pie");
        publishAll();
        mvc.perform(get("/api/v1/lessons/" + lessonOf(page)))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.alt").value("Una bandera"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.caption").value("Pie"))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.imageId").value(img));
        String tooLong = "x".repeat(201);
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"alt\":\"" + tooLong + "\",\"caption\":\"\"}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"alt\":\"\",\"caption\":\"\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.imageId").value(img))
                .andExpect(jsonPath("$.content.alt").value(""));
    }

    @Test
    void imageIdRulesAreEnforced() throws Exception {
        String page = createPage("U", "L", "P");
        String img = upload(PNG, "a.png");
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"IMAGE\",\"content\":{}}"))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"IMAGE\",\"imageId\":\"" + java.util.UUID.randomUUID()
                                + "\",\"content\":{}}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_NOT_FOUND"));
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"TEXT\",\"imageId\":\"" + img + "\",\"content\":"
                                + "{\"type\":\"doc\",\"content\":[]}}"))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void publicContentEndpointHasCacheHeadersAndHonoursEtag() throws Exception {
        String img = upload(PNG, "a.png");
        String etag = mvc.perform(get("/api/v1/lesson-images/" + img + "/content"))
                .andExpect(status().isOk())
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL,
                        org.hamcrest.Matchers.containsString("immutable")))
                .andReturn().getResponse().getHeader(HttpHeaders.ETAG);
        mvc.perform(get("/api/v1/lesson-images/" + img + "/content").header(HttpHeaders.IF_NONE_MATCH, etag))
                .andExpect(status().isNotModified());
    }

    @Test
    void adminEndpointsRejectStudentsAndAnonymous() throws Exception {
        String img = upload(PNG, "a.png");
        mvc.perform(get("/api/v1/admin/lesson-images").with(student)).andExpect(status().isForbidden());
        mvc.perform(get("/api/v1/admin/lesson-images")).andExpect(status().isUnauthorized());
        mvc.perform(multipart("/api/v1/admin/lesson-images")
                        .file(new MockMultipartFile("file", "a.png", "image/png", PNG)).with(student))
                .andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img).with(student)).andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + img)).andExpect(status().isUnauthorized());
    }

    private String cardWithPictures(String page, String front, String back) throws Exception {
        String frontJson = front == null ? "{\"kind\":\"ICON\",\"icon\":\"star\"}"
                : "{\"kind\":\"IMAGE\",\"imageId\":\"" + front + "\",\"alt\":\"\"}";
        String backJson = back == null ? "{\"kind\":\"TEXT\",\"text\":\"x\"}"
                : "{\"kind\":\"IMAGE\",\"imageId\":\"" + back + "\",\"alt\":\"\"}";
        String json = mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FLIP_CARD\",\"content\":{\"front\":" + frontJson + ",\"back\":" + backJson + "}}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    /** Spec 080: a flip card's front or back picture keeps the image in use, in the draft or the published version. */
    @Test
    void flipCardPicturesKeepTheImageInUse_andFollowReplacements() throws Exception {
        String page = createPage("U", "L", "P");
        String front = upload(PNG, "front.png");
        String back = upload(PNG, "back.png");
        String frontCard = cardWithPictures(page, front, null);
        String backCard = cardWithPictures(page, null, back);

        mvc.perform(delete("/api/v1/admin/lesson-images/" + front).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_IN_USE"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("L › P")));

        // the back picture is used only by the published version once the draft card is gone
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin)).andExpect(status().isOk());
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + backCard).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + back).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_IMAGE_IN_USE"));

        // replacing the front picture's file bumps the version the card shows
        mvc.perform(multipart("/api/v1/admin/lesson-images/" + front + "/file")
                        .file(new MockMultipartFile("file", "n.jpg", "image/jpeg", JPEG))
                        .with(r -> { r.setMethod("PUT"); return r; }).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));
        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(jsonPath("$[0].content.front.imageId").value(front))
                .andExpect(jsonPath("$[0].content.front.version").value(2));

        // deleting the cards (and publishing that) frees both pictures, which stay in the library until deleted
        mvc.perform(delete("/api/v1/admin/lesson-page-blocks/" + frontCard).with(admin))
                .andExpect(status().isNoContent());
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin)).andExpect(status().isOk());
        assertEquals(2, imageRows());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + front).with(admin)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/admin/lesson-images/" + back).with(admin)).andExpect(status().isNoContent());
        assertEquals(0, imageRows());
    }

    /** Spec 079: visitors see only published pages, so publish what the test built first. */
    private void publishAll() throws Exception {
        com.kuky.backend.lessons.PagePublishing.publishAll(mvc, admin, jdbc);
    }
}

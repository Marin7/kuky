package com.kuky.backend.lessons;

import com.jayway.jsonpath.JsonPath;
import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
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
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 081: the shared audio library — upload, list, rename, replace, delete, public bytes. */
class LessonAudioIntegrationTest extends AbstractIntegrationTest {

    /** An "MP3": an ID3 tag header followed by padding (the sniffer only looks at the first bytes). */
    static byte[] mp3(int size) {
        byte[] d = new byte[size];
        d[0] = 'I';
        d[1] = 'D';
        d[2] = '3';
        for (int i = 3; i < size; i++) d[i] = (byte) i;
        return d;
    }

    private static final byte[] WAV = "RIFF$\0\0\0WAVEfmt data".getBytes(StandardCharsets.ISO_8859_1);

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
        jdbc.update("DELETE FROM lesson_audio");
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private String createPage(String lessonTitle, String pageTitle) throws Exception {
        String unit = JsonPath.read(mvc.perform(post("/api/v1/admin/courses/a1/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Unidad " + lessonTitle, "d")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        String lesson = JsonPath.read(mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(lessonTitle, "d")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        return JsonPath.read(mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(pageTitle, "")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String upload(byte[] data, String name, String durationMs) throws Exception {
        MockMultipartHttpServletRequestBuilder req = multipart("/api/v1/admin/lesson-audio");
        req.file(new MockMultipartFile("file", name, "application/octet-stream", data));
        if (durationMs != null) req.param("durationMs", durationMs);
        String json = mvc.perform(req.with(admin))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String buttonWithAudio(String page, String audioId) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"BUTTON\",\"content\":{\"label\":\"Escucha\",\"color\":\"blue\","
                                + "\"size\":\"MEDIUM\",\"audioId\":\"" + audioId + "\"}}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private void removeAudio(String block) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"content\":{\"label\":\"Escucha\",\"color\":\"blue\",\"size\":\"MEDIUM\"}}"))
                .andExpect(status().isOk());
    }

    private int audioRows() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM lesson_audio", Integer.class);
        return n == null ? 0 : n;
    }

    @Test
    void uploadDerivesNameKeepsDurationAndListsNewestFirst() throws Exception {
        upload(mp3(64), "el perro.mp3", "1240");
        upload(WAV, "gato.wav", "999999999");
        mvc.perform(get("/api/v1/admin/lesson-audio").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.pageSize").value(24))
                .andExpect(jsonPath("$.items[0].name").value("gato"))
                .andExpect(jsonPath("$.items[0].contentType").value("audio/wav"))
                .andExpect(jsonPath("$.items[0].durationMs").doesNotExist())
                .andExpect(jsonPath("$.items[1].name").value("el perro"))
                .andExpect(jsonPath("$.items[1].fileName").value("el perro.mp3"))
                .andExpect(jsonPath("$.items[1].contentType").value("audio/mpeg"))
                .andExpect(jsonPath("$.items[1].durationMs").value(1240))
                .andExpect(jsonPath("$.items[1].version").value(1))
                .andExpect(jsonPath("$.items[1].usageCount").value(0));
    }

    @Test
    void uploadRejectsFakeEmptyAndOversizedFilesStoringNothing() throws Exception {
        byte[] fake = "<html></html>".getBytes(StandardCharsets.UTF_8);
        byte[] png = {(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1};
        byte[] big = mp3(10 * 1024 * 1024 + 1);
        for (byte[] bad : new byte[][]{fake, png, new byte[0], big}) {
            mvc.perform(multipart("/api/v1/admin/lesson-audio")
                            .file(new MockMultipartFile("file", "x.mp3", "audio/mpeg", bad)).with(admin))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("INVALID_LESSON_AUDIO"));
        }
        assertEquals(0, audioRows());
    }

    @Test
    void libraryIsTeacherOnly() throws Exception {
        mvc.perform(get("/api/v1/admin/lesson-audio")).andExpect(status().is4xxClientError());
        mvc.perform(get("/api/v1/admin/lesson-audio").with(student)).andExpect(status().isForbidden());
        mvc.perform(multipart("/api/v1/admin/lesson-audio")
                        .file(new MockMultipartFile("file", "a.mp3", "audio/mpeg", mp3(32))).with(student))
                .andExpect(status().isForbidden());
    }

    @Test
    void publicContentIsCacheableAndHonoursRanges() throws Exception {
        byte[] data = mp3(100);
        String id = upload(data, "a.mp3", null);
        String url = "/api/v1/lesson-audio/" + id + "/content?v=1";
        String etag = "\"" + id + "-1\"";

        mvc.perform(get(url))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.CONTENT_TYPE, "audio/mpeg"))
                .andExpect(header().string(HttpHeaders.ACCEPT_RANGES, "bytes"))
                .andExpect(header().string(HttpHeaders.ETAG, etag))
                .andExpect(header().string(HttpHeaders.CACHE_CONTROL, "max-age=31536000, public, immutable"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().bytes(data));

        byte[] first = new byte[10];
        System.arraycopy(data, 0, first, 0, 10);
        mvc.perform(get(url).header(HttpHeaders.RANGE, "bytes=0-9"))
                .andExpect(status().isPartialContent())
                .andExpect(header().string(HttpHeaders.CONTENT_RANGE, "bytes 0-9/100"))
                .andExpect(content().bytes(first));

        mvc.perform(get(url).header(HttpHeaders.IF_NONE_MATCH, etag))
                .andExpect(status().isNotModified());

        mvc.perform(get("/api/v1/lesson-audio/" + java.util.UUID.randomUUID() + "/content"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_AUDIO_NOT_FOUND"));
    }

    @Test
    void renameValidatesTheName() throws Exception {
        String id = upload(mp3(32), "a.mp3", null);
        mvc.perform(put("/api/v1/admin/lesson-audio/" + id).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"  el perro  \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("el perro"))
                .andExpect(jsonPath("$.version").value(1));
        for (String bad : new String[]{"\"\"", "\"   \"", "\"\\u0007\\u0008\"", "\"" + "x".repeat(101) + "\""}) {
            mvc.perform(put("/api/v1/admin/lesson-audio/" + id).with(admin)
                            .contentType(MediaType.APPLICATION_JSON).content("{\"name\":" + bad + "}"))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
        mvc.perform(put("/api/v1/admin/lesson-audio/" + java.util.UUID.randomUUID()).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"x\"}"))
                .andExpect(status().isNotFound());
    }

    @Test
    void replacingTheFileBumpsTheVersionEverywhere() throws Exception {
        String page = createPage("Saludos", "Página 1");
        String id = upload(mp3(32), "a.mp3", null);
        mvc.perform(put("/api/v1/admin/lesson-audio/" + id).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"hola\"}"))
                .andExpect(status().isOk());
        String block = buttonWithAudio(page, id);

        mvc.perform(multipart(HttpMethod.PUT, "/api/v1/admin/lesson-audio/" + id + "/file")
                        .file(new MockMultipartFile("file", "b.wav", "audio/wav", WAV))
                        .with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.name").value("hola"))
                .andExpect(jsonPath("$.contentType").value("audio/wav"));

        mvc.perform(get("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(block))
                .andExpect(jsonPath("$[0].content.audioVersion").value(2));
    }

    @Test
    void deleteIsRefusedWhileTheDraftOrThePublishedVersionUsesTheClip() throws Exception {
        String page = createPage("Saludos", "Página 1");
        String id = upload(mp3(32), "a.mp3", null);
        String block = buttonWithAudio(page, id);
        PagePublishing.publishAll(mvc, admin, jdbc);

        mvc.perform(get("/api/v1/admin/lesson-audio").with(admin))
                .andExpect(jsonPath("$.items[0].usageCount").value(1)); // same block in both versions

        mvc.perform(delete("/api/v1/admin/lesson-audio/" + id).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_AUDIO_IN_USE"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Saludos › Página 1")));

        removeAudio(block); // draft no longer uses it, the published version still does
        mvc.perform(delete("/api/v1/admin/lesson-audio/" + id).with(admin))
                .andExpect(status().isConflict());

        PagePublishing.publishAll(mvc, admin, jdbc);
        mvc.perform(delete("/api/v1/admin/lesson-audio/" + id).with(admin))
                .andExpect(status().isNoContent());
        assertEquals(0, audioRows());
    }

    @Test
    void clipsOfAChatAreProtected_inTheDraftThePublishedVersionAndAfterADiscard() throws Exception {
        clipsOfAConversationAreProtected("CHAT", "\"contact\":\"L\"");
    }

    @Test
    void clipsOfASceneAreProtected_inTheDraftThePublishedVersionAndAfterADiscard() throws Exception {
        clipsOfAConversationAreProtected("SCENE", "\"character\":\"Chica\"");
    }

    /** Specs 098, 099: a conversation keeps its clips in its content, with no foreign key behind the refusal. */
    private void clipsOfAConversationAreProtected(String type, String speaker) throws Exception {
        String page = createPage("Chats", "Página 1");
        String id = upload(mp3(32), "a.mp3", null);
        String url = "/api/v1/admin/lesson-audio/" + id;
        String with = "{" + speaker + ",\"messages\":[{\"audioId\":\"" + id + "\",\"reply\":{\"kind\":\"TEXT\","
                + "\"answers\":[\"sí\"]}},{\"audioId\":\"" + id + "\"}]}";
        String without = "{" + speaker + ",\"messages\":[{\"text\":\"a\"}]}";
        String block = JsonPath.read(mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/blocks").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"type\":\"" + type + "\",\"content\":" + with + "}"))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");

        // Draft only. Two messages with the same clip are one use.
        mvc.perform(get("/api/v1/admin/lesson-audio").with(admin))
                .andExpect(jsonPath("$.items[0].usageCount").value(1));
        mvc.perform(delete(url).with(admin)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LESSON_AUDIO_IN_USE"))
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("Chats › Página 1")));

        // Both versions, then the published one only.
        PagePublishing.publishAll(mvc, admin, jdbc);
        mvc.perform(delete(url).with(admin)).andExpect(status().isConflict());
        updateChat(block, without);
        mvc.perform(get("/api/v1/admin/lesson-audio").with(admin))
                .andExpect(jsonPath("$.items[0].usageCount").value(1));
        mvc.perform(delete(url).with(admin)).andExpect(status().isConflict());

        // Discarding brings it back to the draft.
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/discard").with(admin)).andExpect(status().isOk());
        mvc.perform(delete(url).with(admin)).andExpect(status().isConflict());

        updateChat(block, without);
        PagePublishing.publishAll(mvc, admin, jdbc);
        mvc.perform(delete(url).with(admin)).andExpect(status().isNoContent());
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + with + "}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_AUDIO_NOT_FOUND"));
    }

    private void updateChat(String block, String content) throws Exception {
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + content + "}"))
                .andExpect(status().isOk());
    }

    /** The lock behind it: a delete waits for a chat being saved with the clip, and then sees the new use. */
    @Test
    void deletingWaitsForAChatThatIsAttachingTheClip() throws Exception {
        String page = createPage("Carrera", "Página 1");
        String id = upload(mp3(32), "a.mp3", null);
        try (java.sql.Connection saving = jdbc.getDataSource().getConnection()) {
            saving.setAutoCommit(false);
            try (java.sql.Statement st = saving.createStatement()) {
                st.execute("SELECT id FROM lesson_audio WHERE id = '" + id + "' FOR KEY SHARE");
                st.execute("INSERT INTO lesson_page_blocks (lesson_page_id, type, content, display_order, row_index) VALUES ('"
                        + page + "', 'CHAT', '{\"messages\":[{\"audioId\":\"" + id + "\"}]}', 0, 0)");
                var deleting = java.util.concurrent.CompletableFuture.supplyAsync(() -> {
                    try {
                        return mvc.perform(delete("/api/v1/admin/lesson-audio/" + id).with(admin))
                                .andReturn().getResponse().getStatus();
                    } catch (Exception e) {
                        throw new IllegalStateException(e);
                    }
                });
                Thread.sleep(300);
                assertEquals(false, deleting.isDone());
                saving.commit();
                assertEquals(409, deleting.get(10, java.util.concurrent.TimeUnit.SECONDS));
            } finally {
                saving.rollback();
                saving.setAutoCommit(true);
            }
        }
        assertEquals(1, audioRows());
    }

    @Test
    void deletingAnUnusedClipWorksAndAnUnknownOneIs404() throws Exception {
        String id = upload(mp3(32), "a.mp3", null);
        mvc.perform(delete("/api/v1/admin/lesson-audio/" + id).with(admin)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/admin/lesson-audio/" + id).with(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_AUDIO_NOT_FOUND"));
    }
}

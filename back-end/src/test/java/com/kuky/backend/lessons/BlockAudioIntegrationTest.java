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
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 081: a BUTTON or FLIP_CARD carries an optional library clip through draft, publish and discard. */
class BlockAudioIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private String page;
    private String lesson;
    private String clip;

    @BeforeEach
    void setUp() throws Exception {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = authentication(new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
        clean();
        String unit = id(mvc.perform(post("/api/v1/admin/courses/a1/units").with(admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"U\",\"description\":\"d\"}")));
        lesson = id(mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"L\",\"description\":\"d\"}")));
        page = id(mvc.perform(post("/api/v1/admin/lessons/" + lesson + "/pages").with(admin)
                .contentType(MediaType.APPLICATION_JSON).content("{\"title\":\"P\",\"description\":\"\"}")));
        clip = id(mvc.perform(multipart("/api/v1/admin/lesson-audio")
                .file(new MockMultipartFile("file", "perro.mp3", "audio/mpeg", LessonAudioIntegrationTest.mp3(64)))
                .with(admin)));
    }

    @AfterEach
    void cleanUp() {
        clean();
    }

    private void clean() {
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
        jdbc.update("DELETE FROM lesson_audio");
    }

    private static String id(org.springframework.test.web.servlet.ResultActions r) throws Exception {
        return JsonPath.read(r.andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
    }

    private String blocksUrl() {
        return "/api/v1/admin/lesson-pages/" + page + "/blocks";
    }

    private static String button(String audio) {
        return "{\"label\":\"Escucha\",\"color\":\"blue\",\"size\":\"MEDIUM\""
                + (audio == null ? "" : ",\"audioId\":" + audio) + "}";
    }

    private static String card(String audio, String backText) {
        return "{\"front\":{\"kind\":\"ICON\",\"icon\":\"star\",\"label\":\"Perro\"},"
                + "\"back\":{\"kind\":\"TEXT\",\"text\":\"" + backText + "\"},\"color\":\"blue\",\"size\":\"SMALL\""
                + (audio == null ? "" : ",\"audioId\":" + audio) + "}";
    }

    private String create(String type, String content) throws Exception {
        return id(mvc.perform(post(blocksUrl()).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"type\":\"" + type + "\",\"content\":" + content + "}")));
    }

    private UUID storedAudio(String table, String block) {
        return jdbc.queryForObject("SELECT audio_id FROM " + table + " WHERE id = ?::uuid", UUID.class, block);
    }

    @Test
    void buttonsAndCardsCarryTheirClipInTheirContent() throws Exception {
        String quoted = "\"" + clip + "\"";
        mvc.perform(post(blocksUrl()).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"BUTTON\",\"content\":" + button(quoted) + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content.label").value("Escucha"))
                .andExpect(jsonPath("$.content.audioId").value(clip))
                .andExpect(jsonPath("$.content.audioVersion").value(1));
        mvc.perform(post(blocksUrl()).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"FLIP_CARD\",\"content\":" + card(quoted, "el perro") + "}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.content.back.text").value("el perro"))
                .andExpect(jsonPath("$.content.audioId").value(clip));
        // Never stored inside the JSONB: only in the column.
        Integer inJson = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE content ->> 'audioId' IS NOT NULL", Integer.class);
        assertEquals(0, inJson);
    }

    @Test
    void anUpdateWithoutAudioRemovesItAndKeepsTheClipInTheLibrary() throws Exception {
        String block = create("BUTTON", button("\"" + clip + "\""));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + button(null) + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.audioId").doesNotExist());
        assertNull(storedAudio("lesson_page_blocks", block));
        String card = create("FLIP_CARD", card("\"" + clip + "\"", "x"));
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + card).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + card("null", "y") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.audioId").doesNotExist());
        assertNull(storedAudio("lesson_page_blocks", card));
        assertEquals(1, jdbc.queryForObject("SELECT count(*) FROM lesson_audio", Integer.class));
    }

    @Test
    void unknownClipIs404AndMalformedIs422() throws Exception {
        mvc.perform(post(blocksUrl()).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"BUTTON\",\"content\":" + button("\"" + UUID.randomUUID() + "\"") + "}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_AUDIO_NOT_FOUND"));
        mvc.perform(post(blocksUrl()).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"type\":\"BUTTON\",\"content\":" + button("\"nope\"") + "}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        assertEquals(0, jdbc.queryForObject("SELECT count(*) FROM lesson_page_blocks", Integer.class));
    }

    @Test
    void otherBlockTypesIgnoreTheKey() throws Exception {
        String text = create("TEXT_INPUT", "{\"label\":\"Nombre\",\"audioId\":\"" + clip + "\"}");
        assertNull(storedAudio("lesson_page_blocks", text));
        mvc.perform(get(blocksUrl()).with(admin))
                .andExpect(jsonPath("$[0].content.audioId").doesNotExist());
    }

    @Test
    void visitorsHearOnlyThePublishedClipAndDiscardRestoresIt() throws Exception {
        String block = create("BUTTON", button(null));
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin)).andExpect(status().isOk());
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + button("\"" + clip + "\"") + "}"))
                .andExpect(status().isOk());

        // Draft has the clip, visitors do not yet.
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks[0].content.audioId").doesNotExist());

        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/publish").with(admin)).andExpect(status().isOk());
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.audioId").value(clip))
                .andExpect(jsonPath("$.pages[0].blocks[0].content.audioVersion").value(1));
        assertEquals(UUID.fromString(clip), storedAudio("lesson_page_published_blocks", block));

        // Remove it in the draft, then discard: the published clip comes back to the draft.
        mvc.perform(put("/api/v1/admin/lesson-page-blocks/" + block).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"content\":" + button(null) + "}"))
                .andExpect(status().isOk());
        assertNull(storedAudio("lesson_page_blocks", block));
        mvc.perform(post("/api/v1/admin/lesson-pages/" + page + "/discard").with(admin)).andExpect(status().isOk());
        assertEquals(UUID.fromString(clip), storedAudio("lesson_page_blocks", block));
    }

    @Test
    void anIncompleteCardWithAudioStaysHiddenFromVisitors() throws Exception {
        create("FLIP_CARD", "{\"front\":{\"kind\":\"ICON\",\"icon\":\"star\",\"label\":\"\"},"
                + "\"back\":{\"kind\":\"TEXT\",\"text\":\"\"},\"audioId\":\"" + clip + "\"}");
        PagePublishing.publishAll(mvc, admin, jdbc);
        mvc.perform(get("/api/v1/lessons/" + lesson))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pages[0].blocks.length()").value(0));
    }
}

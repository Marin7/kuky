package com.kuky.backend.games;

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
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 092: "La rueda de letras" — player and teacher endpoints against Postgres (CI only). */
class LetterWheelIntegrationTest extends AbstractIntegrationTest {

    private static final String WHEELS = "/api/v1/games/letter-wheel/wheels";
    private static final String ADMIN = "/api/v1/admin/games/letter-wheel/wheels";

    /** Ten letters A–J; the words never appear in clues, so a leak is easy to spot. */
    private static final String[][] TEN = {
            {"A", "ARBOLITO"}, {"B", "BARQUITO"}, {"C", "CASITA"}, {"D", "DIENTECITO"}, {"E", "ESCUELITA"},
            {"F", "FLORECITA"}, {"G", "GATITO"}, {"H", "HELADITO"}, {"I", "ISLITA"}, {"J", "JARDINCITO"}};

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private RequestPostProcessor user;
    private RequestPostProcessor student;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = auth("a@kuky.es", "ROLE_ADMIN");
        user = auth("u@kuky.es", "ROLE_USER");
        student = auth("s@kuky.es", "ROLE_STUDENT");
        jdbc.update("DELETE FROM letter_wheels");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM letter_wheels");
    }

    private static RequestPostProcessor auth(String email, String role) {
        return authentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority(role))));
    }

    private static String lettersJson(String[][] rows) {
        StringBuilder sb = new StringBuilder("[");
        for (String[] r : rows) {
            if (sb.length() > 1) sb.append(',');
            sb.append("{\"letter\":\"").append(r[0]).append("\",\"mode\":\"STARTS\",\"word\":\"")
                    .append(r[1]).append("\",\"clue\":\"Pista ").append(r[0]).append("\"}");
        }
        return sb.append(']').toString();
    }

    private String insert(String topic, int order) {
        return jdbc.queryForObject(
                "INSERT INTO letter_wheels (topic, letters, display_order) VALUES (?, CAST(? AS jsonb), ?) "
                        + "RETURNING id::text",
                String.class, topic, lettersJson(TEN), order);
    }

    private String version(String id) throws Exception {
        String json = mvc.perform(get(WHEELS + "/" + id).with(user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.version");
    }

    private static String playBody(String version, String answers, boolean end) {
        return "{\"version\":\"" + version + "\",\"answers\":[" + answers + "],\"end\":" + end + "}";
    }

    private static String saveBody(String topic, String[][] rows) {
        return "{\"topic\":\"" + topic + "\",\"letters\":" + lettersJson(rows) + "}";
    }

    private String create(String topic) throws Exception {
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody(topic, TEN)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private List<String> adminTopics() throws Exception {
        String json = mvc.perform(get(ADMIN).with(admin)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$[*].topic");
    }

    // ---- US1: play --------------------------------------------------------------------------

    @Test
    void player_endpoints_areOpenToSignedOutVisitors() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(get(WHEELS)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get(WHEELS + "/" + id)).andExpect(status().isOk());
        mvc.perform(post(WHEELS + "/" + id + "/play").contentType(MediaType.APPLICATION_JSON)
                .content(playBody(version(id), "", false))).andExpect(status().isOk());
    }

    @Test
    void list_andStart_neverContainAWord() throws Exception {
        String id = insert("Casa", 0);
        String list = mvc.perform(get(WHEELS).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].number").value(1))
                .andExpect(jsonPath("$[0].topic").value("Casa"))
                .andExpect(jsonPath("$[0].letterCount").value(10))
                .andReturn().getResponse().getContentAsString();
        String start = mvc.perform(get(WHEELS + "/" + id).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.letters.length()").value(10))
                .andExpect(jsonPath("$.letters[0].letter").value("A"))
                .andExpect(jsonPath("$.letters[0].mode").value("STARTS"))
                .andExpect(jsonPath("$.letters[0].clue").value("Pista A"))
                .andExpect(jsonPath("$.letters[0].word").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        for (String[] r : TEN) {
            assertThat(list).doesNotContain(r[1]);
            assertThat(start).doesNotContain(r[1]);
        }
    }

    @Test
    void play_whilePlaying_revealsOnlyWrongWords() throws Exception {
        String id = insert("Casa", 0);
        String json = mvc.perform(post(WHEELS + "/" + id + "/play").with(student)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id),
                                "{\"letter\":\"A\",\"answer\":\"arbolito\"},{\"letter\":\"B\",\"answer\":\"barco\"}",
                                false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLAYING"))
                .andExpect(jsonPath("$.right").value(1))
                .andExpect(jsonPath("$.wrong").value(1))
                .andExpect(jsonPath("$.pending").value(8))
                .andExpect(jsonPath("$.letters[0].state").value("RIGHT"))
                .andExpect(jsonPath("$.letters[0].word").doesNotExist())
                .andExpect(jsonPath("$.letters[1].state").value("WRONG"))
                .andExpect(jsonPath("$.letters[1].word").value("BARQUITO"))
                .andExpect(jsonPath("$.letters[1].given").doesNotExist())
                .andExpect(jsonPath("$.letters[2].state").value("PENDING"))
                .andReturn().getResponse().getContentAsString();
        assertThat(json).doesNotContain("ARBOLITO").doesNotContain("CASITA");
    }

    @Test
    void play_withEnd_revealsEveryWord() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(post(WHEELS + "/" + id + "/play").with(user)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id), "{\"letter\":\"B\",\"answer\":\"barco\"}", true)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("FINISHED"))
                .andExpect(jsonPath("$.letters[0].word").value("ARBOLITO"))
                .andExpect(jsonPath("$.letters[0].given").doesNotExist())
                .andExpect(jsonPath("$.letters[0].alternatives").doesNotExist())
                .andExpect(jsonPath("$.letters[1].given").value("barco"))
                .andExpect(jsonPath("$.letters[9].word").value("JARDINCITO"));
    }

    @Test
    void play_closeAnswer_isRight_withTheWordItWasCloseTo() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(post(WHEELS + "/" + id + "/play").with(user)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id),
                                "{\"letter\":\"A\",\"answer\":\"arbolto\"},{\"letter\":\"B\",\"answer\":\"barquitos\"}",
                                false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLAYING"))
                .andExpect(jsonPath("$.right").value(2))
                .andExpect(jsonPath("$.letters[0].state").value("RIGHT"))
                .andExpect(jsonPath("$.letters[0].close").value("TYPO"))
                .andExpect(jsonPath("$.letters[0].closeTo").value("ARBOLITO"))
                .andExpect(jsonPath("$.letters[0].word").doesNotExist())
                .andExpect(jsonPath("$.letters[1].close").value("PLURAL"))
                .andExpect(jsonPath("$.letters[2].close").doesNotExist())
                .andExpect(jsonPath("$.letters[2].closeTo").doesNotExist());
    }

    @Test
    void play_invalidHistory_isRefused() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(post(WHEELS + "/" + id + "/play").with(user)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id),
                                "{\"letter\":\"A\",\"answer\":\"x\"},{\"letter\":\"A\",\"answer\":\"y\"}", false)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void play_staleVersion_isChanged_andMissingWheel_isNotFound() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(post(WHEELS + "/" + id + "/play").with(user)
                        .contentType(MediaType.APPLICATION_JSON).content(playBody("old", "", false)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("LETTER_WHEEL_CHANGED"));
        mvc.perform(get(WHEELS + "/" + UUID.randomUUID()).with(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LETTER_WHEEL_NOT_FOUND"));
        mvc.perform(get(WHEELS + "/not-a-uuid").with(user))
                .andExpect(status().isNotFound());
    }

    // ---- US4: teacher -----------------------------------------------------------------------

    @Test
    void admin_endpoints_areTeacherOnly() throws Exception {
        mvc.perform(get(ADMIN).with(user)).andExpect(status().isForbidden());
        mvc.perform(post(ADMIN).with(student).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", TEN))).andExpect(status().isForbidden());
    }

    @Test
    void create_appendsLast_normalizedAndSorted() throws Exception {
        create("Primera");
        String[][] rows = TEN.clone();
        rows[0] = new String[]{"j", "jardincito"};
        rows[9] = new String[]{"A", "ArBoLiTo"};
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("  Segunda  ", rows)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(2))
                .andExpect(jsonPath("$.topic").value("Segunda"))
                .andExpect(jsonPath("$.letterCount").value(10))
                .andExpect(jsonPath("$.letters[0].letter").value("A"))
                .andExpect(jsonPath("$.letters[0].word").value("ARBOLITO"))
                .andExpect(jsonPath("$.letters[9].letter").value("J"));
    }

    @Test
    void otherAcceptedAnswers_areSaved_accepted_andShownOnlyOnceFinished() throws Exception {
        String body = saveBody("Barcos", TEN).replace(
                "\"word\":\"BARQUITO\",",
                "\"word\":\"BARQUITO\",\"alternatives\":[\" barquichuelo \",\"barquito\",\"\"],");
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.letters[1].alternatives[0]").value("BARQUICHUELO"))
                .andExpect(jsonPath("$.letters[1].alternatives.length()").value(1))
                .andExpect(jsonPath("$.letters[0].alternatives.length()").value(0))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        String answer = "{\"letter\":\"B\",\"answer\":\"barquichuelo\"}";

        mvc.perform(post(WHEELS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id), answer, false)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.letters[1].state").value("RIGHT"))
                .andExpect(jsonPath("$.letters[1].alternatives").doesNotExist());
        mvc.perform(post(WHEELS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id), answer, true)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.letters[1].word").value("BARQUITO"))
                .andExpect(jsonPath("$.letters[1].alternatives[0]").value("BARQUICHUELO"))
                .andExpect(jsonPath("$.letters[0].alternatives").doesNotExist());

        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body.replace("barquichuelo", "lancha")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void create_refusesInvalidWheels() throws Exception {
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", java.util.Arrays.copyOf(TEN, 9))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        String[][] noFit = TEN.clone();
        noFit[1] = new String[]{"B", "CASA"};
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", noFit)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.startsWith("Letra B:")));
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", TEN).replace("\"mode\":\"STARTS\"", "\"mode\":\"NOPE\"")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void update_bumpsVersion_soAnOldGameIsChanged() throws Exception {
        String id = create("Uno");
        String v = version(id);
        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Uno editada", TEN)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topic").value("Uno editada"));
        mvc.perform(post(WHEELS + "/" + id + "/play").with(user)
                        .contentType(MediaType.APPLICATION_JSON).content(playBody(v, "", false)))
                .andExpect(status().isConflict());
        mvc.perform(get(ADMIN + "/" + id).with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.letters.length()").value(10));
    }

    @Test
    void move_andDelete_keepPositionsContiguous() throws Exception {
        create("A");
        create("B");
        String c = create("C");
        mvc.perform(put(ADMIN + "/" + c + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"position\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].topic").value("C"));
        assertThat(adminTopics()).containsExactly("C", "A", "B");
        mvc.perform(put(ADMIN + "/" + c + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":99}")).andExpect(status().isOk());
        assertThat(adminTopics()).containsExactly("A", "B", "C");

        String json = mvc.perform(get(ADMIN).with(admin)).andReturn().getResponse().getContentAsString();
        String a = JsonPath.read(json, "$[0].id");
        mvc.perform(delete(ADMIN + "/" + a).with(admin)).andExpect(status().isNoContent());
        String after = mvc.perform(get(ADMIN).with(admin)).andReturn().getResponse().getContentAsString();
        List<Integer> positions = JsonPath.read(after, "$[*].position");
        assertThat(positions).containsExactly(1, 2);
        mvc.perform(get(WHEELS + "/" + a).with(user)).andExpect(status().isNotFound());
    }
}

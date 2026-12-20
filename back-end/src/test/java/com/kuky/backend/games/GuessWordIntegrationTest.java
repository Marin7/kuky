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

/** Spec 091: "Adivina la palabra" — player and teacher endpoints against Postgres (CI only). */
class GuessWordIntegrationTest extends AbstractIntegrationTest {

    private static final String WORDS = "/api/v1/games/guess-word/words";
    private static final String ADMIN = "/api/v1/admin/games/guess-word/words";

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
        jdbc.update("DELETE FROM guess_word_words");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM guess_word_words");
    }

    private static RequestPostProcessor auth(String email, String role) {
        return authentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority(role))));
    }

    private String insert(String word, String description, int order) {
        return jdbc.queryForObject(
                "INSERT INTO guess_word_words (word, description, display_order) VALUES (?, ?, ?) RETURNING id::text",
                String.class, word, description, order);
    }

    private String version(String id) throws Exception {
        String json = mvc.perform(get(WORDS + "/" + id).with(user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.version");
    }

    private String playBody(String version, String moves) {
        return "{\"version\":\"" + version + "\",\"moves\":[" + moves + "]}";
    }

    private static String body(String word, String description) {
        return "{\"word\":\"" + word + "\",\"description\":\"" + description + "\"}";
    }

    private String create(String word) throws Exception {
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body(word, "Descripción de " + word)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private List<String> adminWords() throws Exception {
        String json = mvc.perform(get(ADMIN).with(admin)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$[*].word");
    }

    // ---- US1: play --------------------------------------------------------------------------

    @Test
    void player_endpoints_areOpenToSignedOutVisitors() throws Exception {
        String id = insert("MARIPOSA", "Insecto", 0);
        mvc.perform(get(WORDS)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get(WORDS + "/" + id)).andExpect(status().isOk());
        mvc.perform(post(WORDS + "/" + id + "/play").contentType(MediaType.APPLICATION_JSON)
                .content(playBody(version(id), ""))).andExpect(status().isOk());
    }

    @Test
    void start_returnsClueAndHiddenLayout_neverTheWord() throws Exception {
        String id = insert("ARCO IRIS", "Arco de colores", 0);
        String json = mvc.perform(get(WORDS + "/" + id).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.description").value("Arco de colores"))
                .andExpect(jsonPath("$.maxLives").value(6))
                .andExpect(jsonPath("$.number").value(1))
                .andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.tiles.length()").value(9))
                .andExpect(jsonPath("$.tiles[4].kind").value("SPACE"))
                .andExpect(jsonPath("$.word").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertThat(json).doesNotContain("ARCO").doesNotContain("IRIS");
    }

    @Test
    void play_inProgress_neverContainsTheWord() throws Exception {
        String id = insert("MARIPOSA", "Insecto con alas", 0);
        String v = version(id);
        String json = mvc.perform(post(WORDS + "/" + id + "/play").with(student)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(v, "{\"letter\":\"A\"},{\"letter\":\"t\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLAYING"))
                .andExpect(jsonPath("$.livesLeft").value(5))
                .andExpect(jsonPath("$.tiles[1].char").value("A"))
                .andExpect(jsonPath("$.tiles[0].char").value(org.hamcrest.Matchers.nullValue()))
                .andExpect(jsonPath("$.tried[1].correct").value(false))
                .andExpect(jsonPath("$.lastMove.type").value("LETTER"))
                .andExpect(jsonPath("$.word").doesNotExist())
                .andExpect(jsonPath("$.found").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        assertThat(json).doesNotContain("MARIPOSA");
    }

    @Test
    void play_emptyHistory_isAFreshRound() throws Exception {
        String id = insert("MARIPOSA", "Insecto", 0);
        mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id), "")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PLAYING"))
                .andExpect(jsonPath("$.livesLeft").value(6));
    }

    @Test
    void play_resolverRight_wins_andShowsWord() throws Exception {
        String id = insert("CANCIÓN", "Música", 0);
        mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id), "{\"word\":\"cancion\"}")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("WON"))
                .andExpect(jsonPath("$.word").value("CANCIÓN"))
                .andExpect(jsonPath("$.found.length()").value(7));
    }

    @Test
    void play_sixMisses_lose() throws Exception {
        String id = insert("MARIPOSA", "Insecto", 0);
        String moves = String.join(",", List.of("T", "B", "C", "D", "E", "F").stream()
                .map(l -> "{\"letter\":\"" + l + "\"}").toList());
        mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(version(id), moves)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("LOST"))
                .andExpect(jsonPath("$.livesLeft").value(0))
                .andExpect(jsonPath("$.word").value("MARIPOSA"));
    }

    @Test
    void play_invalidMoves_are422() throws Exception {
        String id = insert("MARIPOSA", "Insecto", 0);
        String v = version(id);
        for (String moves : new String[]{"{\"letter\":\"1\"}", "{\"letter\":\"A\",\"word\":\"B\"}", "{}",
                "{\"word\":\"gato!\"}"}) {
            mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                            .content(playBody(v, moves)))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
        String tooMany = String.join(",", java.util.Collections.nCopies(61, "{\"letter\":\"A\"}"));
        mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(v, tooMany)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void unknownOrMalformedId_is404() throws Exception {
        mvc.perform(get(WORDS + "/" + UUID.randomUUID()).with(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("GUESS_WORD_NOT_FOUND"));
        mvc.perform(get(WORDS + "/not-a-uuid").with(user)).andExpect(status().isNotFound());
        mvc.perform(post(WORDS + "/not-a-uuid/play").with(user).contentType(MediaType.APPLICATION_JSON)
                .content(playBody("x", ""))).andExpect(status().isNotFound());
    }

    @Test
    void play_withOutdatedVersion_is409_andMissingVersionIs400() throws Exception {
        String id = insert("MARIPOSA", "Insecto", 0);
        String v = version(id);
        jdbc.update("UPDATE guess_word_words SET description = 'Otra', updated_at = now() + interval '1 second' "
                + "WHERE id = ?::uuid", id);
        mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(playBody(v, "{\"letter\":\"A\"}")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("GUESS_WORD_CHANGED"));
        mvc.perform(post(WORDS + "/" + id + "/play").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"moves\":[]}"))
                .andExpect(status().isBadRequest());
    }

    // ---- US2: list ----------------------------------------------------------------------------

    @Test
    void list_isOrdered_andNeverShowsWordOrDescription() throws Exception {
        mvc.perform(get(WORDS).with(user)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        insert("ARCO IRIS", "Arco de colores", 1);
        insert("MARIPOSA", "Insecto con alas", 0);
        String json = mvc.perform(get(WORDS).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].number").value(1))
                .andExpect(jsonPath("$[0].letterCount").value(8))
                .andExpect(jsonPath("$[1].number").value(2))
                .andExpect(jsonPath("$[1].letterCount").value(8))
                .andReturn().getResponse().getContentAsString();
        assertThat(json).doesNotContain("MARIPOSA").doesNotContain("ARCO").doesNotContain("Insecto")
                .doesNotContain("colores");
    }

    // ---- US3: teacher -------------------------------------------------------------------------

    @Test
    void admin_endpoints_areTeacherOnly() throws Exception {
        mvc.perform(get(ADMIN)).andExpect(status().isUnauthorized());
        mvc.perform(get(ADMIN).with(user)).andExpect(status().isForbidden());
        mvc.perform(post(ADMIN).with(student).contentType(MediaType.APPLICATION_JSON)
                .content(body("gato", "Animal"))).andExpect(status().isForbidden());
    }

    @Test
    void create_normalizes_appendsLast_andRejectsDuplicates() throws Exception {
        create("mariposa");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("  canción ", "Música con letra")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.word").value("CANCIÓN"))
                .andExpect(jsonPath("$.position").value(2))
                .andExpect(jsonPath("$.letterCount").value(7));
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("Canción", "Otra")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_GUESS_WORD"));
        assertThat(adminWords()).containsExactly("MARIPOSA", "CANCIÓN");
    }

    @Test
    void create_rejectsInvalidInput() throws Exception {
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("hola!", "Saludo")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("!")));
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content(body("a", "Letra"))).andExpect(status().isUnprocessableEntity());
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content(body("gato", " "))).andExpect(status().isBadRequest());
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content(body("gato", "y".repeat(301)))).andExpect(status().isBadRequest());
    }

    @Test
    void update_keepsPosition_andRejectsDuplicate() throws Exception {
        create("mariposa");
        String id = create("gato");
        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("perro", "Animal que ladra")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.word").value("PERRO"))
                .andExpect(jsonPath("$.position").value(2));
        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(body("Mariposa", "x")))
                .andExpect(status().isConflict());
        mvc.perform(put(ADMIN + "/" + UUID.randomUUID()).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content(body("loro", "Ave"))).andExpect(status().isNotFound());
    }

    @Test
    void move_toAnyPosition_clamped_keepsPositionsContiguous() throws Exception {
        String a = create("uno");
        create("dos");
        create("tres");
        String d = create("cuatro");
        create("cinco");

        mvc.perform(put(ADMIN + "/" + d + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"position\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].word").value("CUATRO"))
                .andExpect(jsonPath("$[4].position").value(5));
        assertThat(adminWords()).containsExactly("CUATRO", "UNO", "DOS", "TRES", "CINCO");

        mvc.perform(put(ADMIN + "/" + a + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":999}")).andExpect(status().isOk());
        assertThat(adminWords()).containsExactly("CUATRO", "DOS", "TRES", "CINCO", "UNO");

        mvc.perform(put(ADMIN + "/" + a + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":3}")).andExpect(status().isOk());
        assertThat(adminWords()).containsExactly("CUATRO", "DOS", "UNO", "TRES", "CINCO");

        mvc.perform(put(ADMIN + "/" + a + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":0}")).andExpect(status().isOk());
        assertThat(adminWords()).containsExactly("UNO", "CUATRO", "DOS", "TRES", "CINCO");

        mvc.perform(put(ADMIN + "/" + a + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":1}")).andExpect(status().isOk());
        assertThat(adminWords()).containsExactly("UNO", "CUATRO", "DOS", "TRES", "CINCO");

        List<Integer> orders = jdbc.queryForList(
                "SELECT display_order FROM guess_word_words ORDER BY display_order", Integer.class);
        assertThat(orders).containsExactly(0, 1, 2, 3, 4);
    }

    @Test
    void delete_compactsPositions() throws Exception {
        create("uno");
        String b = create("dos");
        create("tres");
        mvc.perform(delete(ADMIN + "/" + b).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get(ADMIN).with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].word").value("TRES"))
                .andExpect(jsonPath("$[1].position").value(2));
        mvc.perform(delete(ADMIN + "/" + b).with(admin)).andExpect(status().isNotFound());
    }
}

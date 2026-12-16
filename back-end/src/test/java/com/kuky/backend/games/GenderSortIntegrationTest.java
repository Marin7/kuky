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

/** Spec 093: "¿El o la?" — player and teacher endpoints against Postgres (CI only). */
class GenderSortIntegrationTest extends AbstractIntegrationTest {

    private static final String SETS = "/api/v1/games/gender-sort/sets";
    private static final String ADMIN = "/api/v1/admin/games/gender-sort/sets";

    /** Ten nouns; the first is "agua" (EL) with a note. */
    private static final String[][] TEN = {
            {"agua", "EL", "Es femenina."}, {"mano", "LA", ""}, {"mapa", "EL", ""}, {"casa", "LA", ""},
            {"libro", "EL", ""}, {"mesa", "LA", ""}, {"perro", "EL", ""}, {"silla", "LA", ""},
            {"coche", "EL", ""}, {"calle", "LA", ""}};

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;
    private RequestPostProcessor admin;
    private RequestPostProcessor user;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        admin = auth("a@kuky.es", "ROLE_ADMIN");
        user = auth("u@kuky.es", "ROLE_USER");
        jdbc.update("DELETE FROM gender_sort_sets");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM gender_sort_sets");
    }

    private static RequestPostProcessor auth(String email, String role) {
        return authentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority(role))));
    }

    private static String wordsJson(String[][] rows, boolean withIds) {
        StringBuilder sb = new StringBuilder("[");
        for (String[] r : rows) {
            if (sb.length() > 1) sb.append(',');
            sb.append('{');
            if (withIds) sb.append("\"id\":\"").append(UUID.randomUUID()).append("\",");
            sb.append("\"word\":\"").append(r[0]).append("\",\"article\":\"").append(r[1])
                    .append("\",\"hint\":\"\",\"note\":\"").append(r[2]).append("\"}");
        }
        return sb.append(']').toString();
    }

    private String insert(String topic, int order) {
        return jdbc.queryForObject(
                "INSERT INTO gender_sort_sets (topic, words, display_order) VALUES (?, CAST(? AS jsonb), ?) "
                        + "RETURNING id::text",
                String.class, topic, wordsJson(TEN, true), order);
    }

    private String startJson(String id) throws Exception {
        return mvc.perform(get(SETS + "/" + id).with(user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private static String sortBody(String version, String wordId, String article) {
        return "{\"version\":\"" + version + "\",\"wordId\":\"" + wordId + "\",\"article\":\"" + article + "\"}";
    }

    private static String saveBody(String topic, String words) {
        return "{\"topic\":\"" + topic + "\",\"words\":" + words + "}";
    }

    private String create(String topic) throws Exception {
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody(topic, wordsJson(TEN, false))))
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
    void player_endpoints_requireSignIn() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(get(SETS)).andExpect(status().isUnauthorized());
        mvc.perform(get(SETS + "/" + id)).andExpect(status().isUnauthorized());
        mvc.perform(post(SETS + "/" + id + "/sort").contentType(MediaType.APPLICATION_JSON)
                .content(sortBody("x", "y", "EL"))).andExpect(status().isUnauthorized());
        mvc.perform(post(SETS + "/" + id + "/reveal").contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":\"x\"}")).andExpect(status().isUnauthorized());
    }

    @Test
    void list_andStart_neverContainAnArticleOrNote() throws Exception {
        String id = insert("Casa", 0);
        String list = mvc.perform(get(SETS).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].number").value(1))
                .andExpect(jsonPath("$[0].topic").value("Casa"))
                .andExpect(jsonPath("$[0].wordCount").value(10))
                .andReturn().getResponse().getContentAsString();
        String start = startJson(id);
        assertThat(JsonPath.<Integer>read(start, "$.words.length()")).isEqualTo(10);
        assertThat(JsonPath.<String>read(start, "$.words[0].word")).isEqualTo("agua");
        for (String json : List.of(list, start)) {
            assertThat(json).doesNotContain("article").doesNotContain("note")
                    .doesNotContain("Es femenina").doesNotContain("\"EL\"").doesNotContain("\"LA\"");
        }
    }

    @Test
    void sort_judgesAndReturnsTheArticleAndNote() throws Exception {
        String id = insert("Casa", 0);
        String start = startJson(id);
        String version = JsonPath.read(start, "$.version");
        String agua = JsonPath.read(start, "$.words[0].id");
        mvc.perform(post(SETS + "/" + id + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "LA")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.article").value("EL"))
                .andExpect(jsonPath("$.note").value("Es femenina."));
        mvc.perform(post(SETS + "/" + id + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "EL")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true));
    }

    @Test
    void reveal_returnsEveryArticle() throws Exception {
        String id = insert("Casa", 0);
        String version = JsonPath.read(startJson(id), "$.version");
        mvc.perform(post(SETS + "/" + id + "/reveal").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"version\":\"" + version + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.words.length()").value(10))
                .andExpect(jsonPath("$.words[0].article").value("EL"))
                .andExpect(jsonPath("$.words[1].article").value("LA"));
    }

    @Test
    void sort_errors() throws Exception {
        String id = insert("Casa", 0);
        String start = startJson(id);
        String version = JsonPath.read(start, "$.version");
        String agua = JsonPath.read(start, "$.words[0].id");
        String sort = SETS + "/" + id + "/sort";
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody("2020-01-01T00:00:00Z", agua, "EL")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("GENDER_SORT_SET_CHANGED"));
        mvc.perform(post(SETS + "/" + id + "/reveal").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"version\":\"2020-01-01T00:00:00Z\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, UUID.randomUUID().toString(), "EL")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "LOS")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(get(SETS + "/" + UUID.randomUUID()).with(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("GENDER_SORT_SET_NOT_FOUND"));
        mvc.perform(get(SETS + "/not-a-uuid").with(user)).andExpect(status().isNotFound());
    }

    // ---- US3: teacher -----------------------------------------------------------------------

    @Test
    void admin_endpoints_areTeacherOnly() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(get(ADMIN).with(user)).andExpect(status().isForbidden());
        mvc.perform(post(ADMIN).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", wordsJson(TEN, false)))).andExpect(status().isForbidden());
        mvc.perform(put(ADMIN + "/" + id).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", wordsJson(TEN, false)))).andExpect(status().isForbidden());
        mvc.perform(put(ADMIN + "/" + id + "/position").with(user).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":1}")).andExpect(status().isForbidden());
        mvc.perform(delete(ADMIN + "/" + id).with(user)).andExpect(status().isForbidden());
    }

    @Test
    void create_normalizesAndAssignsIds_update_changesTheVersion() throws Exception {
        String words = wordsJson(TEN, false).replace("\"agua\"", "\"  Agua \"");
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Comida", words)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.wordCount").value(10))
                .andExpect(jsonPath("$.words[0].word").value("agua"))
                .andExpect(jsonPath("$.words[0].article").value("EL"))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        String firstId = JsonPath.read(json, "$.words[0].id");
        assertThat(firstId).isNotBlank();

        String version = JsonPath.read(startJson(id), "$.version");
        String edited = wordsJson(TEN, false).replaceFirst("\\{", "{\"id\":\"" + firstId + "\",");
        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Comida 2", edited)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topic").value("Comida 2"))
                .andExpect(jsonPath("$.words[0].id").value(firstId));
        mvc.perform(post(SETS + "/" + id + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, firstId, "EL")))
                .andExpect(status().isConflict());
    }

    @Test
    void create_validation() throws Exception {
        String nine = wordsJson(java.util.Arrays.copyOf(TEN, 9), false);
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(saveBody("x", nine)))
                .andExpect(status().isUnprocessableEntity());
        String dup = wordsJson(TEN, false).replace("\"mano\"", "\"agua\"");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(saveBody("x", dup)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value("Las palabras 1 y 2 están repetidas."));
        String longHint = wordsJson(TEN, false).replaceFirst("\"hint\":\"\"", "\"hint\":\"" + "x".repeat(41) + "\"");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", longHint)))
                .andExpect(status().isUnprocessableEntity());
        String noArticle = wordsJson(TEN, false).replaceFirst("\"article\":\"EL\",", "");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", noArticle)))
                .andExpect(status().isUnprocessableEntity());
        String badArticle = wordsJson(TEN, false).replaceFirst("\"EL\"", "\"LOS\"");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", badArticle)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void move_andDelete_keepPositionsContiguous() throws Exception {
        String a = create("A");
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

        mvc.perform(delete(ADMIN + "/" + a).with(admin)).andExpect(status().isNoContent());
        assertThat(adminTopics()).containsExactly("B", "C");
        List<Integer> orders = jdbc.queryForList(
                "SELECT display_order FROM gender_sort_sets ORDER BY display_order", Integer.class);
        assertThat(orders).containsExactly(0, 1);
        mvc.perform(get(SETS + "/" + a).with(user)).andExpect(status().isNotFound());
    }
}

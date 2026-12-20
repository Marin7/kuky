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

/** Specs 093, 094: the two-box sorting game — player and teacher endpoints against Postgres (CI only). */
class ChoiceSortIntegrationTest extends AbstractIntegrationTest {

    private static final String SETS = "/api/v1/games/choice-sort/gender/sets";
    private static final String ADMIN = "/api/v1/admin/games/choice-sort/gender/sets";
    private static final String SER_SETS = "/api/v1/games/choice-sort/ser-estar/sets";
    private static final String SER_ADMIN = "/api/v1/admin/games/choice-sort/ser-estar/sets";

    /** Ten nouns; the first is "agua" (EL) with a note. */
    private static final String[][] TEN = {
            {"agua", "EL", "Es femenina."}, {"mano", "LA", ""}, {"mapa", "EL", ""}, {"casa", "LA", ""},
            {"libro", "EL", ""}, {"mesa", "LA", ""}, {"perro", "EL", ""}, {"silla", "LA", ""},
            {"coche", "EL", ""}, {"calle", "LA", ""}};

    /** Ten sentences; the first takes ESTAR and has a note. */
    private static final String[][] SENTENCES = {
            {"Madrid ___ en España.", "ESTAR", "estar: ubicación"}, {"Yo ___ de Rumanía.", "SER", ""},
            {"Hoy ___ lunes.", "SER", ""}, {"La puerta ___ abierta.", "ESTAR", ""},
            {"El café ___ caliente.", "ESTAR", ""}, {"Esta mesa ___ de madera.", "SER", ""},
            {"Ana ___ médica.", "SER", ""}, {"Nosotros ___ cansados.", "ESTAR", ""},
            {"___ las tres.", "SER", ""}, {"¿Dónde ___ los niños?", "ESTAR", ""}};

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
        jdbc.update("DELETE FROM choice_sort_sets");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM choice_sort_sets");
    }

    private static RequestPostProcessor auth(String email, String role) {
        return authentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority(role))));
    }

    private static String itemsJson(String[][] rows, boolean withIds) {
        StringBuilder sb = new StringBuilder("[");
        for (String[] r : rows) {
            if (sb.length() > 1) sb.append(',');
            sb.append('{');
            if (withIds) sb.append("\"id\":\"").append(UUID.randomUUID()).append("\",");
            sb.append("\"text\":\"").append(r[0]).append("\",\"choice\":\"").append(r[1])
                    .append("\",\"hint\":\"\",\"note\":\"").append(r[2])
                    .append("\",\"serForm\":\"").append(r[1].equals("SER") || r[1].equals("ESTAR") ? "es" : "")
                    .append("\",\"estarForm\":\"").append(r[1].equals("SER") || r[1].equals("ESTAR") ? "está" : "")
                    .append("\"}");
        }
        return sb.append(']').toString();
    }

    private String insert(String kind, String[][] rows, String topic, int order) {
        return jdbc.queryForObject(
                "INSERT INTO choice_sort_sets (kind, topic, items, display_order) "
                        + "VALUES (?, ?, CAST(? AS jsonb), ?) RETURNING id::text",
                String.class, kind, topic, itemsJson(rows, true), order);
    }

    private String insert(String topic, int order) {
        return insert("GENDER", TEN, topic, order);
    }

    private String startJson(String base, String id) throws Exception {
        return mvc.perform(get(base + "/" + id).with(user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private String startJson(String id) throws Exception {
        return startJson(SETS, id);
    }

    private static String sortBody(String version, String itemId, String choice) {
        return "{\"version\":\"" + version + "\",\"itemId\":\"" + itemId + "\",\"choice\":\"" + choice + "\"}";
    }

    private static String saveBody(String topic, String items) {
        return "{\"topic\":\"" + topic + "\",\"items\":" + items + "}";
    }

    private String create(String base, String[][] rows, String topic) throws Exception {
        String json = mvc.perform(post(base).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody(topic, itemsJson(rows, false))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String create(String topic) throws Exception {
        return create(ADMIN, TEN, topic);
    }

    private List<String> topics(String base) throws Exception {
        String json = mvc.perform(get(base).with(admin)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$[*].topic");
    }

    private List<Integer> orders(String kind) {
        return jdbc.queryForList(
                "SELECT display_order FROM choice_sort_sets WHERE kind = ? ORDER BY display_order",
                Integer.class, kind);
    }

    // ---- play -------------------------------------------------------------------------------

    @Test
    void player_endpoints_areOpenToSignedOutVisitors() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(get(SETS)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        mvc.perform(get(SER_SETS)).andExpect(status().isOk());
        String start = mvc.perform(get(SETS + "/" + id)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        String version = JsonPath.read(start, "$.version");
        mvc.perform(post(SETS + "/" + id + "/sort").contentType(MediaType.APPLICATION_JSON)
                .content(sortBody(version, JsonPath.read(start, "$.items[0].id"), "EL")))
                .andExpect(status().isOk());
        mvc.perform(post(SETS + "/" + id + "/reveal").contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":\"" + version + "\"}")).andExpect(status().isOk());
    }

    @Test
    void list_andStart_neverContainAChoiceOrNote() throws Exception {
        String id = insert("Casa", 0);
        String serId = insert("SER_ESTAR", SENTENCES, "Verbos", 0);
        String list = mvc.perform(get(SETS).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].number").value(1))
                .andExpect(jsonPath("$[0].topic").value("Casa"))
                .andExpect(jsonPath("$[0].itemCount").value(10))
                .andReturn().getResponse().getContentAsString();
        String start = startJson(id);
        assertThat(JsonPath.<String>read(start, "$.kind")).isEqualTo("GENDER");
        assertThat(JsonPath.<Integer>read(start, "$.items.length()")).isEqualTo(10);
        assertThat(JsonPath.<String>read(start, "$.items[0].text")).isEqualTo("agua");
        String serStart = startJson(SER_SETS, serId);
        assertThat(JsonPath.<String>read(serStart, "$.kind")).isEqualTo("SER_ESTAR");
        for (String json : List.of(list, start, serStart)) {
            assertThat(json).doesNotContain("choice").doesNotContain("note").doesNotContain("\"form\"").doesNotContain("ubicación")
                    .doesNotContain("Es femenina").doesNotContain("\"EL\"").doesNotContain("\"ESTAR\"");
        }
    }

    @Test
    void sort_judgesAndReturnsTheChoiceAndNote() throws Exception {
        String id = insert("Casa", 0);
        String start = startJson(id);
        String version = JsonPath.read(start, "$.version");
        String agua = JsonPath.read(start, "$.items[0].id");
        mvc.perform(post(SETS + "/" + id + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "LA")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.choice").value("EL"))
                .andExpect(jsonPath("$.note").value("Es femenina."));
        mvc.perform(post(SETS + "/" + id + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "EL")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(true));
    }

    @Test
    void reveal_returnsEveryChoice() throws Exception {
        String id = insert("Casa", 0);
        String version = JsonPath.read(startJson(id), "$.version");
        mvc.perform(post(SETS + "/" + id + "/reveal").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"version\":\"" + version + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(10))
                .andExpect(jsonPath("$.items[0].choice").value("EL"))
                .andExpect(jsonPath("$.items[1].choice").value("LA"));
    }

    @Test
    void sort_errors() throws Exception {
        String id = insert("Casa", 0);
        String start = startJson(id);
        String version = JsonPath.read(start, "$.version");
        String agua = JsonPath.read(start, "$.items[0].id");
        String sort = SETS + "/" + id + "/sort";
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody("2020-01-01T00:00:00Z", agua, "EL")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("CHOICE_SORT_SET_CHANGED"));
        mvc.perform(post(SETS + "/" + id + "/reveal").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"version\":\"2020-01-01T00:00:00Z\"}"))
                .andExpect(status().isConflict());
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, UUID.randomUUID().toString(), "EL")))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "XX")))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(sort).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, agua, "")))
                .andExpect(status().isBadRequest());
        mvc.perform(get(SETS + "/" + UUID.randomUUID()).with(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("CHOICE_SORT_SET_NOT_FOUND"));
        mvc.perform(get(SETS + "/not-a-uuid").with(user)).andExpect(status().isNotFound());
    }

    // ---- kinds (spec 094) -------------------------------------------------------------------

    @Test
    void aSetIsOnlyReachableUnderItsOwnKind() throws Exception {
        String gender = insert("Casa", 0);
        String ser = insert("SER_ESTAR", SENTENCES, "Verbos", 0);
        mvc.perform(get("/api/v1/games/choice-sort/por-para/sets").with(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("CHOICE_SORT_SET_NOT_FOUND"));
        mvc.perform(get(SER_SETS + "/" + gender).with(user)).andExpect(status().isNotFound());
        mvc.perform(get(SETS + "/" + ser).with(user)).andExpect(status().isNotFound());
        mvc.perform(post(SER_SETS + "/" + gender + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                .content(sortBody("x", UUID.randomUUID().toString(), "SER"))).andExpect(status().isNotFound());
        mvc.perform(post(SER_SETS + "/" + gender + "/reveal").with(user).contentType(MediaType.APPLICATION_JSON)
                .content("{\"version\":\"x\"}")).andExpect(status().isNotFound());
        mvc.perform(get(SER_SETS).with(user))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].number").value(1))
                .andExpect(jsonPath("$[0].id").value(ser));
        assertThat(JsonPath.<Integer>read(startJson(SER_SETS, ser), "$.total")).isEqualTo(1);

        String start = startJson(SER_SETS, ser);
        String version = JsonPath.read(start, "$.version");
        String first = JsonPath.read(start, "$.items[0].id");
        mvc.perform(post(SER_SETS + "/" + ser + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, first, "EL")))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(SER_SETS + "/" + ser + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, first, "SER")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.choice").value("ESTAR"))
                .andExpect(jsonPath("$.form").value("está"));
    }

    // ---- teacher ----------------------------------------------------------------------------

    @Test
    void admin_endpoints_areTeacherOnly() throws Exception {
        String id = insert("Casa", 0);
        mvc.perform(get(ADMIN).with(user)).andExpect(status().isForbidden());
        mvc.perform(post(SER_ADMIN).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", itemsJson(SENTENCES, false)))).andExpect(status().isForbidden());
        mvc.perform(post(ADMIN).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", itemsJson(TEN, false)))).andExpect(status().isForbidden());
        mvc.perform(put(ADMIN + "/" + id).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", itemsJson(TEN, false)))).andExpect(status().isForbidden());
        mvc.perform(put(ADMIN + "/" + id + "/position").with(user).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":1}")).andExpect(status().isForbidden());
        mvc.perform(delete(ADMIN + "/" + id).with(user)).andExpect(status().isForbidden());
    }

    @Test
    void create_normalizesAndAssignsIds_update_changesTheVersion() throws Exception {
        String items = itemsJson(TEN, false).replace("\"agua\"", "\"  Agua \"");
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Comida", items)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.kind").value("GENDER"))
                .andExpect(jsonPath("$.itemCount").value(10))
                .andExpect(jsonPath("$.items[0].text").value("agua"))
                .andExpect(jsonPath("$.items[0].choice").value("EL"))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        String firstId = JsonPath.read(json, "$.items[0].id");
        assertThat(firstId).isNotBlank();

        String version = JsonPath.read(startJson(id), "$.version");
        String edited = itemsJson(TEN, false).replaceFirst("\\{", "{\"id\":\"" + firstId + "\",");
        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Comida 2", edited)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topic").value("Comida 2"))
                .andExpect(jsonPath("$.items[0].id").value(firstId));
        mvc.perform(post(SETS + "/" + id + "/sort").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(sortBody(version, firstId, "EL")))
                .andExpect(status().isConflict());
    }

    @Test
    void serEstar_create_normalizes_ignoresKindInBody_andKeepsGenderPositions() throws Exception {
        insert("Casa", 0);
        String items = itemsJson(SENTENCES, false)
                .replace("\"Madrid ___ en España.\"", "\"Madrid  ____ en España. \"");
        String body = "{\"kind\":\"GENDER\",\"topic\":\"Verbos\",\"items\":" + items + "}";
        String json = mvc.perform(post(SER_ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(body))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.kind").value("SER_ESTAR"))
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.items[0].text").value("Madrid ___ en España."))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        String firstId = JsonPath.read(json, "$.items[0].id");
        mvc.perform(put(SER_ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"kind\":\"GENDER\",\"topic\":\"V\",\"items\":"
                                + items.replaceFirst("\\{", "{\"id\":\"" + firstId + "\",") + "}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.kind").value("SER_ESTAR"))
                .andExpect(jsonPath("$.items[0].id").value(firstId));
        assertThat(orders("GENDER")).containsExactly(0);
        assertThat(orders("SER_ESTAR")).containsExactly(0);

        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", itemsJson(TEN, false)))).andExpect(status().isNotFound());
        mvc.perform(put(ADMIN + "/" + id + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":1}")).andExpect(status().isNotFound());
        mvc.perform(delete(ADMIN + "/" + id).with(admin)).andExpect(status().isNotFound());
    }

    @Test
    void serEstar_validationNamesTheRow() throws Exception {
        for (String[] bad : new String[][]{{"Sin hueco.", "SER"}, {"___ y ___.", "SER"},
                {"x".repeat(118) + " ___", "SER"}, {"Yo ___ aquí.", ""}, {"Yo ___ aquí.", "EL"}}) {
            String[][] rows = SENTENCES.clone();
            rows[0] = new String[]{bad[0], bad[1], ""};
            mvc.perform(post(SER_ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content(saveBody("x", itemsJson(rows, false))))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.startsWith("Frase 1:")));
        }
        String dup = itemsJson(SENTENCES, false).replace("\"Yo ___ de Rumanía.\"", "\"Madrid ___ en España.\"");
        mvc.perform(post(SER_ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(saveBody("x", dup)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value("Las frases 1 y 2 están repetidas."));
        String nine = itemsJson(java.util.Arrays.copyOf(SENTENCES, 9), false);
        mvc.perform(post(SER_ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(saveBody("x", nine)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void create_validation() throws Exception {
        String nine = itemsJson(java.util.Arrays.copyOf(TEN, 9), false);
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(saveBody("x", nine)))
                .andExpect(status().isUnprocessableEntity());
        String dup = itemsJson(TEN, false).replace("\"mano\"", "\"agua\"");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(saveBody("x", dup)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.message").value("Las palabras 1 y 2 están repetidas."));
        String longHint = itemsJson(TEN, false).replaceFirst("\"hint\":\"\"", "\"hint\":\"" + "x".repeat(41) + "\"");
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("x", longHint)))
                .andExpect(status().isUnprocessableEntity());
        for (String bad : List.of(
                itemsJson(TEN, false).replaceFirst("\"choice\":\"EL\",", ""),
                itemsJson(TEN, false).replaceFirst("\"EL\"", "\"LOS\""))) {
            mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content(saveBody("x", bad)))
                    .andExpect(status().isUnprocessableEntity());
        }
    }

    @Test
    void move_andDelete_keepPositionsContiguousPerKind() throws Exception {
        create(SER_ADMIN, SENTENCES, "S1");
        create(SER_ADMIN, SENTENCES, "S2");
        String a = create("A");
        create("B");
        String c = create("C");
        mvc.perform(put(ADMIN + "/" + c + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"position\":1}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].topic").value("C"));
        assertThat(topics(ADMIN)).containsExactly("C", "A", "B");
        mvc.perform(put(ADMIN + "/" + c + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":99}")).andExpect(status().isOk());
        assertThat(topics(ADMIN)).containsExactly("A", "B", "C");

        mvc.perform(delete(ADMIN + "/" + a).with(admin)).andExpect(status().isNoContent());
        assertThat(topics(ADMIN)).containsExactly("B", "C");
        assertThat(orders("GENDER")).containsExactly(0, 1);
        assertThat(topics(SER_ADMIN)).containsExactly("S1", "S2");
        assertThat(orders("SER_ESTAR")).containsExactly(0, 1);
        mvc.perform(get(SETS + "/" + a).with(user)).andExpect(status().isNotFound());
    }
}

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
import java.util.stream.Collectors;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Spec 095: "El intruso" — player and teacher endpoints against Postgres (CI only). */
class OddOneOutIntegrationTest extends AbstractIntegrationTest {

    private static final String SETS = "/api/v1/games/odd-one-out/sets";
    private static final String ADMIN = "/api/v1/admin/games/odd-one-out/sets";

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
        jdbc.update("DELETE FROM odd_one_out_sets");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM odd_one_out_sets");
    }

    private static RequestPostProcessor auth(String email, String role) {
        return authentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority(role))));
    }

    /** One group with the third item as intruder, written the way the teacher sends it. */
    private static String groupJson(int n) {
        return "{\"items\":[{\"text\":\"a" + n + "\"},{\"text\":\"b" + n + "\"},{\"text\":\"mesa" + n
                + "\"},{\"text\":\"d" + n + "\"}],\"intruderIndex\":2,\"explanation\":\"Secreto " + n + ".\"}";
    }

    private static String groupsJson(int count) {
        return IntStream.rangeClosed(1, count).mapToObj(OddOneOutIntegrationTest::groupJson)
                .collect(Collectors.joining(",", "[", "]"));
    }

    private static String saveBody(String topic, String groups) {
        return "{\"topic\":\"" + topic + "\",\"groups\":" + groups + "}";
    }

    private String create(String topic) throws Exception {
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody(topic, groupsJson(5))))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String startJson(String id) throws Exception {
        return mvc.perform(get(SETS + "/" + id).with(user))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private static String pickBody(String version, String groupId, String itemId) {
        return "{\"version\":\"" + version + "\",\"groupId\":\"" + groupId + "\",\"itemId\":\"" + itemId + "\"}";
    }

    private List<String> topics() throws Exception {
        String json = mvc.perform(get(ADMIN).with(admin)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$[*].topic");
    }

    private List<Integer> orders() {
        return jdbc.queryForList("SELECT display_order FROM odd_one_out_sets ORDER BY display_order",
                Integer.class);
    }

    @Test
    void player_endpoints_areOpenToSignedOutVisitors() throws Exception {
        String id = create("Casa");
        mvc.perform(get(SETS)).andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
        String start = mvc.perform(get(SETS + "/" + id)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        mvc.perform(post(SETS + "/" + id + "/pick").contentType(MediaType.APPLICATION_JSON)
                .content(pickBody(JsonPath.read(start, "$.version"), JsonPath.read(start, "$.groups[0].id"),
                        JsonPath.read(start, "$.groups[0].items[0].id")))).andExpect(status().isOk());
    }

    @Test
    void list_andStart_neverContainAnAnswer() throws Exception {
        String id = create("Casa");
        String list = mvc.perform(get(SETS).with(user))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].number").value(1))
                .andExpect(jsonPath("$[0].groupCount").value(5))
                .andReturn().getResponse().getContentAsString();
        String start = startJson(id);
        assertThat(JsonPath.<Integer>read(start, "$.total")).isEqualTo(1);
        assertThat(JsonPath.<Integer>read(start, "$.groups[0].items.length()")).isEqualTo(4);
        for (String json : List.of(list, start)) {
            assertThat(json).doesNotContain("intruder").doesNotContain("explanation").doesNotContain("Secreto");
        }
    }

    @Test
    void pick_judges_andRejectsBadInput() throws Exception {
        String id = create("Casa");
        String start = startJson(id);
        String version = JsonPath.read(start, "$.version");
        String group = JsonPath.read(start, "$.groups[0].id");
        String first = JsonPath.read(start, "$.groups[0].items[0].id");
        String intruder = JsonPath.read(start, "$.groups[0].items[2].id");
        String otherItem = JsonPath.read(start, "$.groups[1].items[0].id");
        String pick = SETS + "/" + id + "/pick";

        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody(version, group, first)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.correct").value(false))
                .andExpect(jsonPath("$.intruderId").value(intruder))
                .andExpect(jsonPath("$.explanation").value("Secreto 1."));
        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody(version, group, intruder)))
                .andExpect(jsonPath("$.correct").value(true));

        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody("2020-01-01T00:00:00Z", group, first)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("ODD_ONE_OUT_SET_CHANGED"));
        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody(version, group, otherItem)))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody(version, UUID.randomUUID().toString(), first)))
                .andExpect(status().isUnprocessableEntity());
        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
        mvc.perform(post(pick).with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody(version, group, "")))
                .andExpect(status().isBadRequest());
        mvc.perform(get(SETS + "/" + UUID.randomUUID()).with(user))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("ODD_ONE_OUT_SET_NOT_FOUND"));
        mvc.perform(get(SETS + "/not-a-uuid").with(user)).andExpect(status().isNotFound());
    }

    @Test
    void admin_endpoints_areTeacherOnly() throws Exception {
        String id = create("Casa");
        mvc.perform(get(ADMIN).with(user)).andExpect(status().isForbidden());
        mvc.perform(get(ADMIN + "/" + id).with(user)).andExpect(status().isForbidden());
        mvc.perform(post(ADMIN).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", groupsJson(5)))).andExpect(status().isForbidden());
        mvc.perform(put(ADMIN + "/" + id).with(user).contentType(MediaType.APPLICATION_JSON)
                .content(saveBody("x", groupsJson(5)))).andExpect(status().isForbidden());
        mvc.perform(put(ADMIN + "/" + id + "/position").with(user).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":1}")).andExpect(status().isForbidden());
        mvc.perform(delete(ADMIN + "/" + id).with(user)).andExpect(status().isForbidden());
    }

    @Test
    void create_normalizes_update_keepsIds_andChangesTheVersion() throws Exception {
        String json = mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Comida", groupsJson(5).replace("\"a1\"", "\"  Perú \""))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.position").value(1))
                .andExpect(jsonPath("$.groupCount").value(5))
                .andExpect(jsonPath("$.groups[0].items[0].text").value("Perú"))
                .andExpect(jsonPath("$.groups[0].intruderIndex").value(2))
                .andReturn().getResponse().getContentAsString();
        String id = JsonPath.read(json, "$.id");
        String groupId = JsonPath.read(json, "$.groups[0].id");
        String itemId = JsonPath.read(json, "$.groups[0].items[0].id");
        String version = JsonPath.read(startJson(id), "$.version");

        String edited = groupsJson(5)
                .replaceFirst("\\{\"items\"", "{\"id\":\"" + groupId + "\",\"items\"")
                .replaceFirst("\\{\"text\":\"a1\"", "{\"id\":\"" + itemId + "\",\"text\":\"a1\"");
        mvc.perform(put(ADMIN + "/" + id).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content(saveBody("Comida 2", edited)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.topic").value("Comida 2"))
                .andExpect(jsonPath("$.groups[0].id").value(groupId))
                .andExpect(jsonPath("$.groups[0].items[0].id").value(itemId));
        mvc.perform(post(SETS + "/" + id + "/pick").with(user).contentType(MediaType.APPLICATION_JSON)
                        .content(pickBody(version, groupId, itemId)))
                .andExpect(status().isConflict());
    }

    @Test
    void create_validation() throws Exception {
        for (String body : List.of(
                saveBody("x", groupsJson(4)),
                saveBody("x", groupsJson(5).replace(",{\"text\":\"d1\"}", "")),
                saveBody("x", groupsJson(5).replace("\"a1\"", "\"a, b\"")),
                saveBody("x", groupsJson(5).replace("\"a1\"", "\"b1\"")),
                saveBody("x", groupsJson(5).replaceFirst("\"intruderIndex\":2,", "")))) {
            mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON).content(body))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
        mvc.perform(post(ADMIN).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topic\":\"x\",\"groups\":\"x\"}"))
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
        assertThat(topics()).containsExactly("C", "A", "B");
        mvc.perform(put(ADMIN + "/" + c + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{\"position\":99}")).andExpect(status().isOk());
        assertThat(topics()).containsExactly("A", "B", "C");
        mvc.perform(put(ADMIN + "/" + c + "/position").with(admin).contentType(MediaType.APPLICATION_JSON)
                .content("{}")).andExpect(status().isBadRequest());

        mvc.perform(delete(ADMIN + "/" + a).with(admin)).andExpect(status().isNoContent());
        assertThat(topics()).containsExactly("B", "C");
        assertThat(orders()).containsExactly(0, 1);
        mvc.perform(get(ADMIN + "/" + a).with(admin)).andExpect(status().isNotFound());
    }
}

package com.kuky.backend.units;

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

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class UnitIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private String createUnit(String course, String title) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/courses/" + course + "/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "Descripción")))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    // ---- US1: create + list ------------------------------------------------------------

    @Test
    void create_appendsInOrder_andListsForCourse() throws Exception {
        createUnit("b1", "Pasado");
        mvc.perform(post("/api/v1/admin/courses/b1/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("  Futuro  ", "Planes")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Futuro"))
                .andExpect(jsonPath("$.courseId").value("b1"))
                .andExpect(jsonPath("$.position").value(1));
        mvc.perform(get("/api/v1/admin/courses/b1/units").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Pasado"))
                .andExpect(jsonPath("$[1].title").value("Futuro"));
    }

    @Test
    void create_rejectsBlankAndTooLongFields() throws Exception {
        String url = "/api/v1/admin/courses/b1/units";
        for (String bad : new String[]{
                body("", "d"), body("   ", "d"), body("t", ""), body("t", "   "),
                body("x".repeat(101), "d"), body("t", "y".repeat(301))}) {
            mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(bad))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
    }

    @Test
    void create_duplicateTitleInSameCourse_isConflict_butAllowedInAnotherCourse() throws Exception {
        createUnit("b1", "Pasado");
        mvc.perform(post("/api/v1/admin/courses/b1/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("PASADO", "otra")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_UNIT_TITLE"));
        createUnit("a1", "Pasado");
    }

    @Test
    void create_unknownCourse_is404() throws Exception {
        mvc.perform(post("/api/v1/admin/courses/zz/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("COURSE_NOT_FOUND"));
    }

    @Test
    void adminEndpoints_requireAdmin() throws Exception {
        String url = "/api/v1/admin/courses/b1/units";
        mvc.perform(get(url)).andExpect(status().isUnauthorized());
        mvc.perform(get(url).with(student)).andExpect(status().isForbidden());
        mvc.perform(post(url).with(student).contentType(MediaType.APPLICATION_JSON)
                .content(body("t", "d"))).andExpect(status().isForbidden());
        mvc.perform(delete("/api/v1/admin/units/" + java.util.UUID.randomUUID()).with(student))
                .andExpect(status().isForbidden());
    }

    // ---- US2: update, reorder, move, delete --------------------------------------------

    @Test
    void update_changesTextOnly_andChecksDuplicates() throws Exception {
        String a = createUnit("b1", "Uno");
        createUnit("b1", "Dos");
        mvc.perform(put("/api/v1/admin/units/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("Uno bis", "Nueva")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Uno bis"))
                .andExpect(jsonPath("$.description").value("Nueva"))
                .andExpect(jsonPath("$.position").value(0))
                .andExpect(jsonPath("$.courseId").value("b1"));
        mvc.perform(put("/api/v1/admin/units/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("dos", "x")))
                .andExpect(status().isConflict());
        // keeping its own title (different case) is fine
        mvc.perform(put("/api/v1/admin/units/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("UNO BIS", "x")))
                .andExpect(status().isOk());
        mvc.perform(put("/api/v1/admin/units/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(" ", "x")))
                .andExpect(status().isBadRequest());
        mvc.perform(put("/api/v1/admin/units/" + java.util.UUID.randomUUID()).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("UNIT_NOT_FOUND"));
    }

    @Test
    void reorder_persists_andRejectsWrongIdSets() throws Exception {
        String a = createUnit("b1", "A");
        String b = createUnit("b1", "B");
        String c = createUnit("b1", "C");
        String other = createUnit("a1", "Otra");
        String url = "/api/v1/admin/courses/b1/units/order";
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orderedIds\":[\"" + c + "\",\"" + a + "\",\"" + b + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("C"))
                .andExpect(jsonPath("$[2].title").value("B"));
        mvc.perform(get("/api/v1/courses/b1"))
                .andExpect(jsonPath("$.units[0].title").value("C"));
        for (String bad : new String[]{
                "[\"" + a + "\",\"" + b + "\"]",                          // missing one
                "[\"" + a + "\",\"" + b + "\",\"" + c + "\",\"" + other + "\"]", // extra/foreign
                "[\"" + a + "\",\"" + a + "\",\"" + b + "\"]"}) {          // duplicate id
            mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                            .content("{\"orderedIds\":" + bad + "}"))
                    .andExpect(status().isUnprocessableEntity())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
    }

    @Test
    void move_appendsToTarget_andCompactsSource() throws Exception {
        String a = createUnit("b1", "A");
        createUnit("b1", "B");
        createUnit("a2", "X");
        mvc.perform(put("/api/v1/admin/units/" + a + "/course").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":\"a2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.courseId").value("a2"))
                .andExpect(jsonPath("$.position").value(1));
        mvc.perform(get("/api/v1/admin/courses/b1/units").with(admin))
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("B"))
                .andExpect(jsonPath("$[0].position").value(0));
        // same-course move is a no-op
        mvc.perform(put("/api/v1/admin/units/" + a + "/course").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":\"a2\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1));
        mvc.perform(put("/api/v1/admin/units/" + a + "/course").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":\"zz\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("COURSE_NOT_FOUND"));
    }

    @Test
    void move_duplicateTitleInTarget_isConflict() throws Exception {
        String a = createUnit("b1", "Igual");
        createUnit("a1", "igual");
        mvc.perform(put("/api/v1/admin/units/" + a + "/course").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":\"a1\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_UNIT_TITLE"));
    }

    @Test
    void delete_removesUnit_andKeepsPositionsContiguous() throws Exception {
        createUnit("b1", "A");
        String b = createUnit("b1", "B");
        createUnit("b1", "C");
        mvc.perform(delete("/api/v1/admin/units/" + b).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/admin/courses/b1/units").with(admin))
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[1].title").value("C"))
                .andExpect(jsonPath("$[1].position").value(1));
        mvc.perform(delete("/api/v1/admin/units/" + b).with(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("UNIT_NOT_FOUND"));
    }

    @Test
    void delete_unitWithLessons_isRefused_untilLessonsAreRemoved() throws Exception {
        String unit = createUnit("b1", "Con lecciones");
        String lesson = JsonPath.read(mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("L1", "d")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString(), "$.id");
        mvc.perform(delete("/api/v1/admin/units/" + unit).with(admin))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("UNIT_HAS_LESSONS"));
        mvc.perform(get("/api/v1/admin/courses/b1/units").with(admin))
                .andExpect(jsonPath("$.length()").value(1));
        mvc.perform(delete("/api/v1/admin/lessons/" + lesson).with(admin)).andExpect(status().isNoContent());
        mvc.perform(delete("/api/v1/admin/units/" + unit).with(admin)).andExpect(status().isNoContent());
    }
}

package com.kuky.backend.lessons;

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

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class LessonIntegrationTest extends AbstractIntegrationTest {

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
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
    }

    private static String body(String title, String description) {
        return "{\"title\":\"" + title + "\",\"description\":\"" + description + "\"}";
    }

    private String createUnit(String course, String title) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/courses/" + course + "/units").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "Descripción")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private String createLesson(String unit, String title) throws Exception {
        String json = mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body(title, "Descripción")))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    // ---- US1: create + list ------------------------------------------------------------

    @Test
    void create_appendsInOrder_andListsAll() throws Exception {
        String unit = createUnit("b1", "U1");
        createLesson(unit, "Primera");
        mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("  Segunda  ", "Algo")))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Segunda"))
                .andExpect(jsonPath("$.unitId").value(unit))
                .andExpect(jsonPath("$.position").value(1));
        mvc.perform(get("/api/v1/admin/lessons").with(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].title").value("Primera"))
                .andExpect(jsonPath("$[1].title").value("Segunda"));
    }

    @Test
    void create_rejectsBlankAndTooLongFields() throws Exception {
        String url = "/api/v1/admin/units/" + createUnit("b1", "U1") + "/lessons";
        for (String bad : new String[]{
                body("", "d"), body("   ", "d"), body("t", ""), body("t", "   "),
                body("x".repeat(101), "d"), body("t", "y".repeat(301))}) {
            mvc.perform(post(url).with(admin).contentType(MediaType.APPLICATION_JSON).content(bad))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        }
    }

    @Test
    void create_duplicateTitleInSameUnit_isConflict_butAllowedInAnotherUnit() throws Exception {
        String u1 = createUnit("b1", "U1");
        String u2 = createUnit("b1", "U2");
        createLesson(u1, "Pasado");
        mvc.perform(post("/api/v1/admin/units/" + u1 + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("PASADO", "otra")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_LESSON_TITLE"));
        createLesson(u2, "Pasado");
    }

    @Test
    void create_unknownUnit_is404() throws Exception {
        mvc.perform(post("/api/v1/admin/units/" + UUID.randomUUID() + "/lessons").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("UNIT_NOT_FOUND"));
    }

    @Test
    void admin_endpoints_requireAdmin() throws Exception {
        String unit = createUnit("b1", "U1");
        mvc.perform(get("/api/v1/admin/lessons")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/admin/lessons").with(student)).andExpect(status().isForbidden());
        mvc.perform(post("/api/v1/admin/units/" + unit + "/lessons").with(student)
                        .contentType(MediaType.APPLICATION_JSON).content(body("t", "d")))
                .andExpect(status().isForbidden());
    }

    // ---- US2: manage -------------------------------------------------------------------

    @Test
    void update_changesText_andRejectsDuplicates() throws Exception {
        String unit = createUnit("b1", "U1");
        String a = createLesson(unit, "A");
        createLesson(unit, "B");
        mvc.perform(put("/api/v1/admin/lessons/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("A2", "nueva")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("A2"))
                .andExpect(jsonPath("$.description").value("nueva"));
        mvc.perform(put("/api/v1/admin/lessons/" + a).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("b", "x")))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_LESSON_TITLE"));
        mvc.perform(put("/api/v1/admin/lessons/" + UUID.randomUUID()).with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content(body("x", "x")))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_NOT_FOUND"));
    }

    @Test
    void reorder_appliesOrder_andRejectsMismatch() throws Exception {
        String unit = createUnit("b1", "U1");
        String a = createLesson(unit, "A");
        String b = createLesson(unit, "B");
        String url = "/api/v1/admin/units/" + unit + "/lessons/order";
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orderedIds\":[\"" + b + "\",\"" + a + "\"]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("B"))
                .andExpect(jsonPath("$[1].position").value(1));
        mvc.perform(put(url).with(admin).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orderedIds\":[\"" + a + "\"]}"))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
    }

    @Test
    void move_toUnitInAnotherCourse_appendsLast_andCompactsSource() throws Exception {
        String src = createUnit("b1", "Origen");
        String dst = createUnit("a1", "Destino");
        createLesson(src, "A");
        String b = createLesson(src, "B");
        String c = createLesson(src, "C");
        createLesson(dst, "X");
        mvc.perform(put("/api/v1/admin/lessons/" + b + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + dst + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unitId").value(dst))
                .andExpect(jsonPath("$.position").value(1));
        mvc.perform(get("/api/v1/units/" + src + "/lessons"))
                .andExpect(jsonPath("$.lessons.length()").value(2))
                .andExpect(jsonPath("$.lessons[1].title").value("C"));
        mvc.perform(get("/api/v1/admin/lessons").with(admin))
                .andExpect(jsonPath("$[?(@.id=='" + c + "')].position").value(1));
        // same unit is a no-op
        mvc.perform(put("/api/v1/admin/lessons/" + b + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + dst + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.position").value(1));
    }

    @Test
    void move_duplicateTitleInTarget_isConflict() throws Exception {
        String src = createUnit("b1", "Origen");
        String dst = createUnit("b1", "Destino");
        String a = createLesson(src, "Mismo");
        createLesson(dst, "mismo");
        mvc.perform(put("/api/v1/admin/lessons/" + a + "/unit").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"unitId\":\"" + dst + "\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("DUPLICATE_LESSON_TITLE"));
    }

    @Test
    void delete_removesLesson_andKeepsPositionsContiguous() throws Exception {
        String unit = createUnit("b1", "U1");
        createLesson(unit, "A");
        String b = createLesson(unit, "B");
        createLesson(unit, "C");
        mvc.perform(delete("/api/v1/admin/lessons/" + b).with(admin)).andExpect(status().isNoContent());
        mvc.perform(get("/api/v1/units/" + unit + "/lessons"))
                .andExpect(jsonPath("$.lessons.length()").value(2))
                .andExpect(jsonPath("$.lessons[1].title").value("C"));
        mvc.perform(delete("/api/v1/admin/lessons/" + b).with(admin))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("LESSON_NOT_FOUND"));
    }

    @Test
    void movingAUnitToAnotherCourse_keepsItsLessons() throws Exception {
        String unit = createUnit("b1", "U1");
        createLesson(unit, "A");
        mvc.perform(put("/api/v1/admin/units/" + unit + "/course").with(admin)
                        .contentType(MediaType.APPLICATION_JSON).content("{\"courseId\":\"a2\"}"))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/units/" + unit + "/lessons"))
                .andExpect(jsonPath("$.unit.courseId").value("a2"))
                .andExpect(jsonPath("$.lessons.length()").value(1));
    }

    // ---- US3: public page --------------------------------------------------------------

    @Test
    void publicPage_worksSignedOut_withCourseInfoAndOrderedLessons() throws Exception {
        String unit = createUnit("b1", "Pasado");
        createLesson(unit, "Uno");
        createLesson(unit, "Dos");
        mvc.perform(get("/api/v1/units/" + unit + "/lessons"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unit.title").value("Pasado"))
                .andExpect(jsonPath("$.unit.courseId").value("b1"))
                .andExpect(jsonPath("$.unit.courseName").value("B1"))
                .andExpect(jsonPath("$.lessons[0].title").value("Uno"))
                .andExpect(jsonPath("$.lessons[1].title").value("Dos"));
    }

    @Test
    void publicPage_emptyUnit_andUnknownUnit() throws Exception {
        String unit = createUnit("b1", "Vacía");
        mvc.perform(get("/api/v1/units/" + unit + "/lessons"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.lessons.length()").value(0));
        mvc.perform(get("/api/v1/units/" + UUID.randomUUID() + "/lessons"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("UNIT_NOT_FOUND"));
    }
}

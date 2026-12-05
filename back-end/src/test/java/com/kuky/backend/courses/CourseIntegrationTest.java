package com.kuky.backend.courses;

import com.kuky.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CourseIntegrationTest extends AbstractIntegrationTest {

    @Autowired private WebApplicationContext context;
    @Autowired private JdbcTemplate jdbc;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(context).apply(springSecurity()).build();
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
    }

    @Test
    void publicList_returnsTheFourFixedCoursesInOrder_withoutAuth() throws Exception {
        mvc.perform(get("/api/v1/courses"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(4))
                .andExpect(jsonPath("$[0].id").value("a1"))
                .andExpect(jsonPath("$[0].name").value("A1"))
                .andExpect(jsonPath("$[1].name").value("A2"))
                .andExpect(jsonPath("$[2].name").value("B1"))
                .andExpect(jsonPath("$[3].name").value("B2"));
    }

    @Test
    void publicDetail_hasEmptyUnitsWhenNone_andUnknownIs404() throws Exception {
        mvc.perform(get("/api/v1/courses/b1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("B1"))
                .andExpect(jsonPath("$.units").isEmpty());
        mvc.perform(get("/api/v1/courses/c1"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("COURSE_NOT_FOUND"));
    }

    @Test
    void publicDetail_listsUnitsInOrder_withoutAuth() throws Exception {
        jdbc.update("INSERT INTO units (course_id, title, description, display_order) VALUES "
                + "('b1', 'Segunda', 'desc 2', 1), ('b1', 'Primera', 'desc 1', 0), "
                + "('a1', 'Otra', 'desc', 0)");
        mvc.perform(get("/api/v1/courses/b1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.units.length()").value(2))
                .andExpect(jsonPath("$.units[0].title").value("Primera"))
                .andExpect(jsonPath("$.units[0].description").value("desc 1"))
                .andExpect(jsonPath("$.units[0].id").isNotEmpty())
                .andExpect(jsonPath("$.units[1].title").value("Segunda"));
        jdbc.update("DELETE FROM lessons");
        jdbc.update("DELETE FROM units");
    }

    @Test
    void coursesCannotBeModified_evenByAdmin() throws Exception {
        var admin = new UsernamePasswordAuthenticationToken(
                "a@kuky.es", null, List.of(new SimpleGrantedAuthority("ROLE_ADMIN")));
        // No write endpoints exist: the only mapping is GET, so these are rejected.
        mvc.perform(post("/api/v1/courses").with(authentication(admin)))
                .andExpect(status().is4xxClientError());
        mvc.perform(delete("/api/v1/courses/a1").with(authentication(admin)))
                .andExpect(status().is4xxClientError());
        mvc.perform(post("/api/v1/courses")).andExpect(status().is4xxClientError());
    }
}

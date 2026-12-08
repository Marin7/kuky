package com.kuky.backend.exams;

import com.kuky.backend.AbstractIntegrationTest;
import com.kuky.backend.exams.service.ExamRegistrationRateLimiter;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/**
 * Shared setup for exam integration tests. The exam tables are independent of everything
 * else, so each test starts from empty tables. The rate limiter is a context-wide singleton,
 * so it is reset before each test, and requests set their client address explicitly with
 * {@link #fromIp(String)} (MockMvc bypasses Tomcat's RemoteIpValve, so X-Forwarded-For
 * would be ignored anyway).
 */
abstract class ExamIntegrationTestSupport extends AbstractIntegrationTest {

    @Autowired
    protected WebApplicationContext webApplicationContext;

    @Autowired
    protected JdbcTemplate jdbc;

    @Autowired
    protected ExamRegistrationRateLimiter rateLimiter;

    protected MockMvc mockMvc;

    @BeforeEach
    void setUpExamSupport() {
        mockMvc = MockMvcBuilders.webAppContextSetup(webApplicationContext).apply(springSecurity()).build();
        jdbc.update("DELETE FROM exam_slots");
        rateLimiter.reset();
    }

    @AfterEach
    void tearDownExamSupport() {
        jdbc.update("DELETE FROM exam_slots");
    }

    protected static RequestPostProcessor fromIp(String ip) {
        return request -> {
            request.setRemoteAddr(ip);
            return request;
        };
    }

    protected static RequestPostProcessor asAdmin() {
        return authentication(new UsernamePasswordAuthenticationToken("admin@kuky.es", null,
                List.of(new SimpleGrantedAuthority("ROLE_ADMIN"))));
    }

    protected static RequestPostProcessor asStudent() {
        return authentication(new UsernamePasswordAuthenticationToken("student@example.com", null,
                List.of(new SimpleGrantedAuthority("ROLE_STUDENT"))));
    }

    protected UUID insertSlot(Instant startsAt, int capacity) {
        return insertSlot(startsAt, capacity, "Aula 2.14");
    }

    protected UUID insertSlot(Instant startsAt, int capacity, String classroom) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO exam_slots (id, starts_at, classroom, capacity) VALUES (?, ?, ?, ?)",
                id, Timestamp.from(startsAt), classroom, capacity);
        return id;
    }

    protected String insertRegistration(UUID slotId, String firstName, String lastName, String email) {
        String token = "tok-" + UUID.randomUUID();
        jdbc.update("""
                INSERT INTO exam_registrations (slot_id, first_name, last_name, email, manage_token, source)
                VALUES (?, ?, ?, ?, ?, 'PUBLIC')
                """, slotId, firstName, lastName, email, token);
        return token;
    }

    protected int seatsTaken(UUID slotId) {
        Integer n = jdbc.queryForObject("SELECT COUNT(*) FROM exam_registrations WHERE slot_id = ?",
                Integer.class, slotId);
        return n == null ? 0 : n;
    }

    protected String tokenOf(String email) {
        return jdbc.queryForObject("SELECT manage_token FROM exam_registrations WHERE email = ?",
                String.class, email);
    }

    /** The five details every public registration must carry, as JSON members. */
    protected static final String DETAILS_JSON = "\"faculty\":\"Litere\",\"specialization\":\"Limbi moderne aplicate\","
            + "\"studyYear\":\"LICENTA_2\",\"examType\":\"L1\",\"level\":\"A2_B1\"";

    protected static String registerJson(UUID slotId, String first, String last, String email) {
        return """
                {"slotId":"%s","firstName":"%s","lastName":"%s","email":"%s",%s}
                """.formatted(slotId, first, last, email, DETAILS_JSON);
    }

    protected ResultActions register(UUID slotId, String first, String last, String email, String ip)
            throws Exception {
        MockHttpServletRequestBuilder req = post("/api/v1/exams/registrations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(registerJson(slotId, first, last, email))
                .with(fromIp(ip));
        return mockMvc.perform(req);
    }
}

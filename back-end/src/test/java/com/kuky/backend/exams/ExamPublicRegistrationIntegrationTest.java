package com.kuky.backend.exams;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US1: anonymous registration on the public page (FR-003 – FR-012, SC-004, SC-006). */
class ExamPublicRegistrationIntegrationTest extends ExamIntegrationTestSupport {

    private final Instant tomorrow = Instant.now().plus(1, ChronoUnit.DAYS);

    @Test
    void listsOnlyUpcomingSlotsWithSeatsLeftAndNoPersonalData() throws Exception {
        UUID upcoming = insertSlot(tomorrow, 30);
        insertSlot(Instant.now().minus(1, ChronoUnit.HOURS), 30);
        insertRegistration(upcoming, "Ioana", "Secretescu", "ioana.secret@example.com");

        String body = mockMvc.perform(get("/api/v1/exams/slots"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].id").value(upcoming.toString()))
                .andExpect(jsonPath("$[0].capacity").value(30))
                .andExpect(jsonPath("$[0].seatsLeft").value(29))
                .andExpect(jsonPath("$[0].classroom").value("Aula 2.14"))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("Ioana", "Secretescu", "ioana.secret");
    }

    @Test
    void registersAnonymouslyAndTakesASeat() throws Exception {
        UUID slot = insertSlot(tomorrow, 2);

        String body = register(slot, " Ștefan ", "Brâncuși", " Stefan@Example.com ", "10.0.0.1")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.firstName").value("Ștefan"))
                .andExpect(jsonPath("$.lastName").value("Brâncuși"))
                .andExpect(jsonPath("$.slot.id").value(slot.toString()))
                .andExpect(jsonPath("$.slot.classroom").value("Aula 2.14"))
                .andReturn().getResponse().getContentAsString();

        assertThat(seatsTaken(slot)).isEqualTo(1);
        String token = tokenOf("stefan@example.com");
        assertThat(token).hasSizeGreaterThanOrEqualTo(43);
        assertThat(body).doesNotContain(token).doesNotContain("stefan@example.com");
    }

    @Test
    void refusesASecondUpcomingSeatForTheSameEmailInAnyCase() throws Exception {
        UUID a = insertSlot(tomorrow, 5);
        UUID b = insertSlot(tomorrow.plus(1, ChronoUnit.DAYS), 5);
        register(a, "Ana", "Pérez", "ana@example.com", "10.0.0.1").andExpect(status().isCreated());

        register(a, "Ana", "Pérez", "ANA@example.com", "10.0.0.2")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_EMAIL_ALREADY_REGISTERED"));
        register(b, "Ana", "Pérez", "  ana@EXAMPLE.com ", "10.0.0.3")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_EMAIL_ALREADY_REGISTERED"));

        assertThat(seatsTaken(a)).isEqualTo(1);
        assertThat(seatsTaken(b)).isZero();
    }

    @Test
    void aPastRegistrationDoesNotBlockANewOne() throws Exception {
        UUID past = insertSlot(Instant.now().minus(10, ChronoUnit.DAYS), 5);
        insertRegistration(past, "Ana", "Pérez", "ana@example.com");
        UUID upcoming = insertSlot(tomorrow, 5);

        register(upcoming, "Ana", "Pérez", "ana@example.com", "10.0.0.1").andExpect(status().isCreated());
    }

    @Test
    void refusesAFullSlot() throws Exception {
        UUID slot = insertSlot(tomorrow, 1);
        register(slot, "Ana", "Pérez", "ana@example.com", "10.0.0.1").andExpect(status().isCreated());

        register(slot, "Bob", "Pop", "bob@example.com", "10.0.0.2")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_FULL"));
    }

    @Test
    void refusesAStartedSlot() throws Exception {
        UUID slot = insertSlot(Instant.now().minus(1, ChronoUnit.MINUTES), 10);

        register(slot, "Ana", "Pérez", "ana@example.com", "10.0.0.1")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_CLOSED"));
    }

    @Test
    void unknownSlotIs404() throws Exception {
        register(UUID.randomUUID(), "Ana", "Pérez", "ana@example.com", "10.0.0.1")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_NOT_FOUND"));
    }

    @Test
    void validatesInput() throws Exception {
        UUID slot = insertSlot(tomorrow, 10);

        register(slot, "", "Pérez", "ana@example.com", "10.0.0.1")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        // Email syntax is checked by the service after trimming, so it is a 422, not a 400.
        register(slot, "Ana", "Pérez", "not-an-email", "10.0.0.1")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        register(slot, "Ana", "Pérez", "ana@localhost", "10.0.0.1")
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));
        register(slot, "A".repeat(101), "Pérez", "ana@example.com", "10.0.0.1")
                .andExpect(status().isBadRequest());
        assertThat(seatsTaken(slot)).isZero();
    }

    @Test
    void throttlesPerClientAddressAndIgnoresForgedForwardedFor() throws Exception {
        UUID slot = insertSlot(tomorrow, 100);
        for (int i = 0; i < 10; i++) {
            register(slot, "S" + i, "Test", "s" + i + "@example.com", "10.1.1.1").andExpect(status().isCreated());
        }

        register(slot, "S10", "Test", "s10@example.com", "10.1.1.1")
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.error").value("RATE_LIMIT_EXCEEDED"));
        // A forged header doesn't change the address the limit is counted against.
        mockMvc.perform(post("/api/v1/exams/registrations")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Forwarded-For", "203.0.113.99")
                        .content(registerJson(slot, "S11", "Test", "s11@example.com"))
                        .with(fromIp("10.1.1.1")))
                .andExpect(status().isTooManyRequests());
        register(slot, "S12", "Test", "s12@example.com", "10.1.1.2").andExpect(status().isCreated());
    }

    @Test
    void neverTouchesSiteAccountsOrBookings() throws Exception {
        String email = "site-user-" + UUID.randomUUID() + "@example.com";
        UUID userId = UUID.randomUUID();
        jdbc.update("INSERT INTO users (id, email, password_hash, status, role, gdpr_consent) "
                + "VALUES (?, ?, 'hash', 'ACTIVE', 'USER', true)", userId, email);
        try {
            String userBefore = jdbc.queryForObject("SELECT row_to_json(u)::text FROM users u WHERE id = ?",
                    String.class, userId);
            Integer bookingsBefore = jdbc.queryForObject("SELECT COUNT(*) FROM bookings", Integer.class);
            UUID slot = insertSlot(tomorrow, 5);

            register(slot, "Site", "User", email, "10.0.0.1").andExpect(status().isCreated());

            assertThat(jdbc.queryForObject("SELECT row_to_json(u)::text FROM users u WHERE id = ?",
                    String.class, userId)).isEqualTo(userBefore);
            assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM bookings", Integer.class))
                    .isEqualTo(bookingsBefore);
        } finally {
            jdbc.update("DELETE FROM users WHERE id = ?", userId);
        }
    }

    private org.springframework.test.web.servlet.ResultActions registerRaw(String json, String ip) throws Exception {
        return mockMvc.perform(post("/api/v1/exams/registrations")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json)
                .with(fromIp(ip)));
    }

    @Test
    void requiresEveryDetailAndRejectsUnknownOptions() throws Exception {
        UUID slot = insertSlot(tomorrow, 5);
        String base = "{\"slotId\":\"" + slot + "\",\"firstName\":\"Ana\",\"lastName\":\"Pop\",\"email\":\"ana@example.com\",";

        // No faculty.
        registerRaw(base + "\"specialization\":\"Drept\",\"studyYear\":\"MASTER_1\",\"examType\":\"L2\",\"level\":\"B1_B2\"}",
                "10.2.0.1").andExpect(status().isBadRequest());
        // Blank specialization.
        registerRaw(base + "\"faculty\":\"Drept\",\"specialization\":\"   \",\"studyYear\":\"MASTER_1\","
                + "\"examType\":\"L2\",\"level\":\"B1_B2\"}", "10.2.0.2").andExpect(status().isBadRequest());
        // No exam type.
        registerRaw(base + "\"faculty\":\"Drept\",\"specialization\":\"Drept\",\"studyYear\":\"MASTER_1\","
                + "\"level\":\"B1_B2\"}", "10.2.0.3").andExpect(status().isBadRequest());
        // Master has no third year; C2 is not offered.
        registerRaw(base + "\"faculty\":\"Drept\",\"specialization\":\"Drept\",\"studyYear\":\"MASTER_3\","
                + "\"examType\":\"L2\",\"level\":\"B1_B2\"}", "10.2.0.4").andExpect(status().isBadRequest());
        registerRaw(base + "\"faculty\":\"Drept\",\"specialization\":\"Drept\",\"studyYear\":\"MASTER_1\","
                + "\"examType\":\"L2\",\"level\":\"C2\"}", "10.2.0.5").andExpect(status().isBadRequest());

        assertThat(seatsTaken(slot)).isZero();
    }

    @Test
    void storesTheTrimmedDetailsForTheTeacher() throws Exception {
        UUID slot = insertSlot(tomorrow, 5);
        registerRaw("{\"slotId\":\"" + slot + "\",\"firstName\":\"Ana\",\"lastName\":\"Pop\","
                + "\"email\":\"ana@example.com\",\"faculty\":\"  Facultatea de Litere  \","
                + "\"specialization\":\" Limbi moderne aplicate \",\"studyYear\":\"LICENTA_3\","
                + "\"examType\":\"L2\",\"level\":\"B2_C1\"}", "10.2.0.6")
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/v1/admin/exams/slots/" + slot + "/registrations").with(asAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].faculty").value("Facultatea de Litere"))
                .andExpect(jsonPath("$[0].specialization").value("Limbi moderne aplicate"))
                .andExpect(jsonPath("$[0].studyYear").value("LICENTA_3"))
                .andExpect(jsonPath("$[0].examType").value("L2"))
                .andExpect(jsonPath("$[0].level").value("B2_C1"));
    }
}

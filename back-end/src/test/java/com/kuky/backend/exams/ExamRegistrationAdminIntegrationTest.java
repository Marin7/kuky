package com.kuky.backend.exams;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US3: the teacher lists, adds, removes and exports registrations (FR-019 – FR-022). */
class ExamRegistrationAdminIntegrationTest extends ExamIntegrationTestSupport {

    private final Instant tomorrow = Instant.now().plus(1, ChronoUnit.DAYS);

    private ResultActions add(UUID slot, String first, String last, String email) throws Exception {
        return mockMvc.perform(post("/api/v1/admin/exams/slots/" + slot + "/registrations").with(asAdmin())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"firstName\":\"%s\",\"lastName\":\"%s\",\"email\":\"%s\",%s}"
                        .formatted(first, last, email, DETAILS_JSON)));
    }

    @Test
    void listsRegistrantsByLastNameWithoutTokens() throws Exception {
        UUID slot = insertSlot(tomorrow, 10);
        String token = insertRegistration(slot, "Zoe", "Zamfir", "zoe@example.com");
        insertRegistration(slot, "Ana", "albu", "ana@example.com");
        insertRegistration(slot, "Bob", "Marin", "bob@example.com");

        String body = mockMvc.perform(get("/api/v1/admin/exams/slots/" + slot + "/registrations").with(asAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].lastName").value("albu"))
                .andExpect(jsonPath("$[1].lastName").value("Marin"))
                .andExpect(jsonPath("$[2].lastName").value("Zamfir"))
                .andExpect(jsonPath("$[2].email").value("zoe@example.com"))
                .andExpect(jsonPath("$[2].source").value("PUBLIC"))
                .andExpect(jsonPath("$[2].registeredAt").exists())
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain(token).doesNotContain("manageToken");
    }

    @Test
    void manualAddFollowsTheSameRulesButIsNotRateLimited() throws Exception {
        UUID slot = insertSlot(tomorrow, 12);
        for (int i = 0; i < 12; i++) {
            add(slot, "S" + i, "Manual", "m" + i + "@example.com")
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.source").value("ADMIN"));
        }
        add(slot, "Extra", "Manual", "extra@example.com")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_FULL"));

        UUID other = insertSlot(tomorrow.plus(1, ChronoUnit.DAYS), 5);
        add(other, "S0", "Manual", "M0@example.com")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_EMAIL_ALREADY_REGISTERED"));

        UUID started = insertSlot(Instant.now().minus(1, ChronoUnit.MINUTES), 5);
        add(started, "Late", "Student", "late@example.com")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_CLOSED"));
    }

    @Test
    void removingFreesTheSeatAndDeactivatesTheLink() throws Exception {
        UUID slot = insertSlot(tomorrow, 1);
        String token = insertRegistration(slot, "Ana", "Pérez", "ana@example.com");
        UUID id = jdbc.queryForObject("SELECT id FROM exam_registrations WHERE manage_token = ?", UUID.class, token);

        mockMvc.perform(delete("/api/v1/admin/exams/registrations/" + id).with(asAdmin()))
                .andExpect(status().isNoContent());

        assertThat(seatsTaken(slot)).isZero();
        mockMvc.perform(get("/api/v1/exams/registrations/" + token)).andExpect(status().isNotFound());
        mockMvc.perform(delete("/api/v1/admin/exams/registrations/" + id).with(asAdmin()))
                .andExpect(status().isNotFound());
    }

    @Test
    void exportsAnExcelFriendlyFormulaSafeCsv() throws Exception {
        UUID slot = insertSlot(tomorrow, 10);
        insertRegistration(slot, "Ștefan", "Brâncuși", "stefan@example.com");
        insertRegistration(slot, "=HYPERLINK(\"x\")", "Ataque", "evil@example.com");

        byte[] csv = mockMvc.perform(get("/api/v1/admin/exams/slots/" + slot + "/registrations.csv").with(asAdmin()))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", org.hamcrest.Matchers.startsWith("text/csv")))
                .andExpect(header().string("Content-Disposition",
                        org.hamcrest.Matchers.containsString("attachment; filename=\"examen-")))
                .andReturn().getResponse().getContentAsByteArray();

        String text = new String(csv, StandardCharsets.UTF_8);
        assertThat(text).startsWith("﻿\"Apellido\";\"Nombre\";\"Email\";\"Facultad\";\"Especialidad\";"
                + "\"Año de estudio\";\"Tipo de examen\";\"Nivel\";\"Fecha de inscripción\"\r\n");
        assertThat(text).contains("\"Ataque\";\"'=HYPERLINK(\"\"x\"\")\";\"evil@example.com\"");
        assertThat(text).contains("\"Brâncuși\";\"Ștefan\";\"stefan@example.com\"");
    }

    @Test
    void unknownSlotIs404() throws Exception {
        mockMvc.perform(get("/api/v1/admin/exams/slots/" + UUID.randomUUID() + "/registrations").with(asAdmin()))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_NOT_FOUND"));
    }

    @Test
    void manualAddRequiresAndStoresTheSameDetails() throws Exception {
        UUID slot = insertSlot(tomorrow, 5);
        mockMvc.perform(post("/api/v1/admin/exams/slots/" + slot + "/registrations").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"firstName\":\"Mihai\",\"lastName\":\"Ionescu\",\"email\":\"mihai@example.com\"}"))
                .andExpect(status().isBadRequest());
        assertThat(seatsTaken(slot)).isZero();

        add(slot, "Mihai", "Ionescu", "mihai@example.com")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.faculty").value("Litere"))
                .andExpect(jsonPath("$.specialization").value("Limbi moderne aplicate"))
                .andExpect(jsonPath("$.studyYear").value("LICENTA_2"))
                .andExpect(jsonPath("$.examType").value("L1"))
                .andExpect(jsonPath("$.level").value("A2_B1"));
    }

    @Test
    void csvIncludesTheStudentsDetailsWithTheirRomanianLabels() throws Exception {
        UUID slot = insertSlot(tomorrow, 5);
        register(slot, "Ioana", "Popescu", "ioana@example.com", "10.3.0.1").andExpect(status().isCreated());
        insertRegistration(slot, "Vechi", "Inscris", "vechi@example.com"); // older than V33_2: no details

        String text = new String(mockMvc.perform(get("/api/v1/admin/exams/slots/" + slot + "/registrations.csv")
                        .with(asAdmin()))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray(), StandardCharsets.UTF_8);

        assertThat(text).contains("\"Popescu\";\"Ioana\";\"ioana@example.com\";\"Litere\";\"Limbi moderne aplicate\";"
                + "\"Anul 2 – licență\";\"L1 – curs obligatoriu limbaj specializat\";\"A2/B1\";");
        assertThat(text).contains("\"Inscris\";\"Vechi\";\"vechi@example.com\";\"\";\"\";\"\";\"\";\"\";");
    }
}

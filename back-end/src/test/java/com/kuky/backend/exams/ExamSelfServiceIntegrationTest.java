package com.kuky.backend.exams;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultActions;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US1 / FR-011: the student's personal management link — view, move, cancel. */
class ExamSelfServiceIntegrationTest extends ExamIntegrationTestSupport {

    private final Instant tomorrow = Instant.now().plus(1, ChronoUnit.DAYS);

    private ResultActions move(String token, UUID target) throws Exception {
        return mockMvc.perform(post("/api/v1/exams/registrations/" + token + "/move")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"slotId\":\"" + target + "\"}")
                .with(fromIp("10.0.0.1")));
    }

    @Test
    void showsOnlyTheOwnersRegistration() throws Exception {
        UUID slot = insertSlot(tomorrow, 5);
        String token = insertRegistration(slot, "Ioana", "Popescu", "ioana@example.com");
        insertRegistration(slot, "Other", "Person", "other@example.com");

        String body = mockMvc.perform(get("/api/v1/exams/registrations/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.firstName").value("Ioana"))
                .andExpect(jsonPath("$.lastName").value("Popescu"))
                .andExpect(jsonPath("$.slot.id").value(slot.toString()))
                .andExpect(jsonPath("$.active").value(true))
                .andReturn().getResponse().getContentAsString();

        assertThat(body).doesNotContain("ioana@example.com", "Other", "other@example.com");
    }

    @Test
    void unknownTokenIs404() throws Exception {
        mockMvc.perform(get("/api/v1/exams/registrations/no-such-token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error").value("EXAM_REGISTRATION_NOT_FOUND"));
    }

    @Test
    void movesToAFreeSlotKeepingTheToken() throws Exception {
        UUID a = insertSlot(tomorrow, 5);
        UUID b = insertSlot(tomorrow.plus(1, ChronoUnit.DAYS), 5, "Aula 1.02");
        String token = insertRegistration(a, "Ioana", "Popescu", "ioana@example.com");

        move(token, b)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.slot.id").value(b.toString()))
                .andExpect(jsonPath("$.slot.classroom").value("Aula 1.02"));

        assertThat(seatsTaken(a)).isZero();
        assertThat(seatsTaken(b)).isEqualTo(1);
        assertThat(tokenOf("ioana@example.com")).isEqualTo(token);
    }

    @Test
    void moveToAFullSlotKeepsTheOriginalSeat() throws Exception {
        UUID a = insertSlot(tomorrow, 5);
        UUID full = insertSlot(tomorrow.plus(1, ChronoUnit.DAYS), 1);
        insertRegistration(full, "Some", "One", "some@example.com");
        String token = insertRegistration(a, "Ioana", "Popescu", "ioana@example.com");

        move(token, full)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_FULL"));

        assertThat(seatsTaken(a)).isEqualTo(1);
        assertThat(seatsTaken(full)).isEqualTo(1);
    }

    @Test
    void moveToTheSameSlotIsRejected() throws Exception {
        UUID a = insertSlot(tomorrow, 5);
        String token = insertRegistration(a, "Ioana", "Popescu", "ioana@example.com");

        move(token, a).andExpect(status().isUnprocessableEntity());
    }

    @Test
    void cancelFreesTheSeatAndDeactivatesTheLink() throws Exception {
        UUID a = insertSlot(tomorrow, 5);
        String token = insertRegistration(a, "Ioana", "Popescu", "ioana@example.com");

        mockMvc.perform(delete("/api/v1/exams/registrations/" + token)).andExpect(status().isNoContent());

        assertThat(seatsTaken(a)).isZero();
        mockMvc.perform(get("/api/v1/exams/registrations/" + token)).andExpect(status().isNotFound());
    }

    @Test
    void aStartedSlotIsInactiveAndCannotBeChanged() throws Exception {
        UUID started = insertSlot(Instant.now().minus(5, ChronoUnit.MINUTES), 5);
        UUID other = insertSlot(tomorrow, 5);
        String token = insertRegistration(started, "Ioana", "Popescu", "ioana@example.com");

        mockMvc.perform(get("/api/v1/exams/registrations/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.active").value(false));
        mockMvc.perform(delete("/api/v1/exams/registrations/" + token))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_CLOSED"));
        move(token, other)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_SLOT_CLOSED"));
        assertThat(seatsTaken(started)).isEqualTo(1);
    }
}

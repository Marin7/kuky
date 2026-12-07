package com.kuky.backend.exams;

import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.ExamSlot;
import com.kuky.backend.exams.service.ExamEmailService;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** US2: the teacher manages exam slots (FR-013 – FR-018). */
class ExamSlotAdminIntegrationTest extends ExamIntegrationTestSupport {

    private static final ZoneId BUCHAREST = ZoneId.of("Europe/Bucharest");

    @MockitoBean
    private ExamEmailService emailService;

    private static String slotJson(String date, String time, String classroom, int capacity) {
        return """
                {"date":"%s","time":"%s","classroom":"%s","capacity":%d}
                """.formatted(date, time, classroom, capacity);
    }

    private String future(int days) {
        return LocalDate.now(BUCHAREST).plusDays(days).toString();
    }

    @Test
    void createsAndListsUpcomingThenPast() throws Exception {
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(3), "09:00", "Aula 2.14", 30)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(future(3)))
                .andExpect(jsonPath("$.time").value("09:00"))
                .andExpect(jsonPath("$.seatsTaken").value(0))
                .andExpect(jsonPath("$.upcoming").value(true))
                .andExpect(jsonPath("$.purgeOn").doesNotExist());
        insertSlot(Instant.now().plus(1, ChronoUnit.DAYS), 10, "Soon");
        insertSlot(Instant.now().minus(2, ChronoUnit.DAYS), 10, "Older past");
        UUID recentPast = insertSlot(Instant.now().minus(1, ChronoUnit.DAYS), 10, "Recent past");
        insertRegistration(recentPast, "Ana", "Pérez", "ana@example.com");

        LocalDate recentPastDate = Instant.now().minus(1, ChronoUnit.DAYS).atZone(BUCHAREST).toLocalDate();
        mockMvc.perform(get("/api/v1/admin/exams/slots").with(asAdmin()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].classroom").value("Soon"))
                .andExpect(jsonPath("$[1].classroom").value("Aula 2.14"))
                .andExpect(jsonPath("$[2].classroom").value("Recent past"))
                .andExpect(jsonPath("$[2].seatsTaken").value(1))
                .andExpect(jsonPath("$[2].upcoming").value(false))
                .andExpect(jsonPath("$[2].purgeOn").value(recentPastDate.plusDays(90).toString()))
                .andExpect(jsonPath("$[3].classroom").value("Older past"));
    }

    @Test
    void dstSwitchDayRoundTripsUnchanged() throws Exception {
        String dstDay = LocalDate.now(BUCHAREST).getYear() + 1 + "-03-28";
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(dstDay, "09:00", "Aula", 5)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.date").value(dstDay))
                .andExpect(jsonPath("$.time").value("09:00"));
    }

    @Test
    void validatesSlots() throws Exception {
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(-1), "09:00", "Aula", 5)))
                .andExpect(status().isUnprocessableEntity());
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(2), "09:00", "Aula", 0)))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(2), "9h", "Aula", 5)))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(2), "09:00", "   ", 5)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void capacityCannotDropBelowSeatsTaken() throws Exception {
        UUID slot = insertSlot(Instant.now().plus(2, ChronoUnit.DAYS), 5);
        insertRegistration(slot, "A", "A", "a@example.com");
        insertRegistration(slot, "B", "B", "b@example.com");
        String date = Instant.now().plus(2, ChronoUnit.DAYS).atZone(BUCHAREST).toLocalDate().toString();
        String time = jdbc.queryForObject(
                "SELECT to_char(starts_at AT TIME ZONE 'Europe/Bucharest', 'HH24:MI') FROM exam_slots WHERE id = ?",
                String.class, slot);

        mockMvc.perform(put("/api/v1/admin/exams/slots/" + slot).with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(date, time, "Aula 2.14", 1)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.error").value("EXAM_CAPACITY_BELOW_REGISTRATIONS"));
    }

    @Test
    void editingDetailsEmailsRegistrantsAndPastSlotsStayEditable() throws Exception {
        UUID upcoming = insertSlot(Instant.now().plus(2, ChronoUnit.DAYS), 5);
        insertRegistration(upcoming, "A", "A", "a@example.com");
        insertRegistration(upcoming, "B", "B", "b@example.com");

        mockMvc.perform(put("/api/v1/admin/exams/slots/" + upcoming).with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(4), "11:30", "Aula 3.01", 5)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.date").value(future(4)))
                .andExpect(jsonPath("$.time").value("11:30"))
                .andExpect(jsonPath("$.classroom").value("Aula 3.01"));
        verify(emailService, times(2)).sendSlotChanged(any(ExamRegistration.class), any(ExamSlot.class));

        Instant pastStart = Instant.now().minus(3, ChronoUnit.DAYS).truncatedTo(ChronoUnit.MINUTES);
        UUID past = insertSlot(pastStart, 5);
        String pastDate = pastStart.atZone(BUCHAREST).toLocalDate().toString();
        String pastTime = String.format("%02d:%02d", pastStart.atZone(BUCHAREST).getHour(),
                pastStart.atZone(BUCHAREST).getMinute());
        // Unchanged past date/time: classroom and capacity can still be edited (FR-015).
        mockMvc.perform(put("/api/v1/admin/exams/slots/" + past).with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(pastDate, pastTime, "Aula corregida", 8)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.classroom").value("Aula corregida"));
        // Changing it to another past moment is refused.
        mockMvc.perform(put("/api/v1/admin/exams/slots/" + past).with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(-5), "10:00", "Aula corregida", 8)))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void deletingAnUpcomingSlotCascadesAndEmailsButAPastOneDoesNotEmail() throws Exception {
        UUID upcoming = insertSlot(Instant.now().plus(2, ChronoUnit.DAYS), 5);
        insertRegistration(upcoming, "A", "A", "a@example.com");
        UUID past = insertSlot(Instant.now().minus(2, ChronoUnit.DAYS), 5);
        insertRegistration(past, "B", "B", "b@example.com");

        mockMvc.perform(delete("/api/v1/admin/exams/slots/" + upcoming).with(asAdmin()))
                .andExpect(status().isNoContent());
        verify(emailService, times(1)).sendSlotCancelled(any(ExamRegistration.class), any(ExamSlot.class));

        mockMvc.perform(delete("/api/v1/admin/exams/slots/" + past).with(asAdmin()))
                .andExpect(status().isNoContent());
        verify(emailService, times(1)).sendSlotCancelled(any(ExamRegistration.class), any(ExamSlot.class));

        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM exam_registrations", Integer.class)).isZero();
    }

    @Test
    void nonAdminsAreRefused() throws Exception {
        mockMvc.perform(get("/api/v1/admin/exams/slots")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/exams/slots").with(asStudent())).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/exams/slots").with(asStudent())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(slotJson(future(2), "09:00", "Aula", 5)))
                .andExpect(status().isForbidden());
        verify(emailService, never()).sendSlotChanged(any(), any());
    }
}

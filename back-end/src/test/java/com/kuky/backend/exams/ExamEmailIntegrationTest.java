package com.kuky.backend.exams;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Emails are sent after commit, carry the management link where specified, and never fail a request (FR-006/007/016). */
@TestPropertySource(properties = "app.mail.enabled=true")
class ExamEmailIntegrationTest extends ExamIntegrationTestSupport {

    @MockitoBean
    private JavaMailSender mailSender;

    private final Instant tomorrow = Instant.now().plus(1, ChronoUnit.DAYS);

    private List<SimpleMailMessage> sent(int expected) {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(mailSender, times(expected)).send(captor.capture());
        return captor.getAllValues();
    }

    @Test
    void confirmationCarriesDetailsAndThePersonalLink() throws Exception {
        UUID slot = insertSlot(tomorrow, 5, "Aula 2.14");
        register(slot, "Ioana", "Popescu", "ioana@example.com", "10.0.0.1").andExpect(status().isCreated());

        SimpleMailMessage msg = sent(1).get(0);
        assertThat(msg.getTo()).containsExactly("ioana@example.com");
        assertThat(msg.getSubject()).startsWith("Inscripción confirmada");
        assertThat(msg.getText())
                .contains("Hola, Ioana")
                .contains("Aula 2.14")
                .contains("hora de Rumanía")
                .contains("http://localhost:8080/examenes/gestionar/" + tokenOf("ioana@example.com"));
    }

    @Test
    void aRefusedRegistrationSendsNothing() throws Exception {
        UUID slot = insertSlot(tomorrow, 1);
        insertRegistration(slot, "Some", "One", "some@example.com");

        register(slot, "Ioana", "Popescu", "ioana@example.com", "10.0.0.1").andExpect(status().isConflict());

        verify(mailSender, never()).send(any(SimpleMailMessage.class));
    }

    @Test
    void aMailFailureDoesNotUndoTheRegistration() throws Exception {
        doThrow(new MailSendException("smtp down")).when(mailSender).send(any(SimpleMailMessage.class));
        UUID slot = insertSlot(tomorrow, 5);

        register(slot, "Ioana", "Popescu", "ioana@example.com", "10.0.0.1").andExpect(status().isCreated());

        assertThat(seatsTaken(slot)).isEqualTo(1);
    }

    @Test
    void slotChangeAndCancellationEmailsGoToEachRegistrant() throws Exception {
        UUID slot = insertSlot(tomorrow, 5, "Aula 2.14");
        String tokenA = insertRegistration(slot, "Ana", "A", "a@example.com");
        insertRegistration(slot, "Bob", "B", "b@example.com");
        String date = tomorrow.plus(1, ChronoUnit.DAYS).atZone(java.time.ZoneId.of("Europe/Bucharest"))
                .toLocalDate().toString();

        mockMvc.perform(put("/api/v1/admin/exams/slots/" + slot).with(asAdmin())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"date\":\"" + date + "\",\"time\":\"10:00\",\"classroom\":\"Aula 9\",\"capacity\":5}"))
                .andExpect(status().isOk());
        List<SimpleMailMessage> changed = sent(2);
        assertThat(changed).allSatisfy(m -> assertThat(m.getSubject()).startsWith("Cambios en tu examen"));
        assertThat(changed).anySatisfy(m -> {
            assertThat(m.getTo()).containsExactly("a@example.com");
            assertThat(m.getText()).contains("Aula 9").contains("/examenes/gestionar/" + tokenA);
        });

        reset(mailSender);
        mockMvc.perform(delete("/api/v1/admin/exams/slots/" + slot).with(asAdmin()))
                .andExpect(status().isNoContent());
        List<SimpleMailMessage> cancelled = sent(2);
        assertThat(cancelled).allSatisfy(m -> {
            assertThat(m.getSubject()).startsWith("Examen cancelado");
            assertThat(m.getText()).contains("http://localhost:8080/examenes").doesNotContain("gestionar");
        });
    }

    @Test
    void studentCancellationSendsACancellationEmail() throws Exception {
        UUID slot = insertSlot(tomorrow, 5);
        String token = insertRegistration(slot, "Ana", "A", "a@example.com");

        mockMvc.perform(delete("/api/v1/exams/registrations/" + token)).andExpect(status().isNoContent());

        verify(mailSender, atLeastOnce()).send(any(SimpleMailMessage.class));
        assertThat(sent(1).get(0).getSubject()).startsWith("Inscripción cancelada");
    }
}

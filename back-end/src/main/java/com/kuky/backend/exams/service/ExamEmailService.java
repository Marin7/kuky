package com.kuky.backend.exams.service;

import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.ExamSlot;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Spanish plain-text emails for the exam zone. Every public method only <em>schedules</em> the
 * send: it runs after the surrounding transaction commits (a rolled-back registration never
 * emails) and each send is logged-and-swallowed, so it can never fail the request (FR-007).
 */
@Service
public class ExamEmailService {

    private static final Logger log = LoggerFactory.getLogger(ExamEmailService.class);
    private static final String SIGNATURE = "\nUn saludo,\nPaula — Destino: Español\n";

    private final JavaMailSender mailSender;
    private final ExamTimes times;
    private final String fromAddress;
    private final boolean mailEnabled;
    private final String baseUrl;

    public ExamEmailService(JavaMailSender mailSender, ExamTimes times,
                            @Value("${app.mail.from:noreply@kuky.es}") String fromAddress,
                            @Value("${app.mail.enabled:false}") boolean mailEnabled,
                            @Value("${app.frontend.base-url}") String baseUrl) {
        this.mailSender = mailSender;
        this.times = times;
        this.fromAddress = fromAddress;
        this.mailEnabled = mailEnabled;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    /** New registration (public or added by the teacher) or a move to another slot. */
    public void sendConfirmation(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Hola, %s:

                Tu inscripción en el examen está confirmada.

                %s
                Si necesitas cancelar tu inscripción o cambiar a otra fecha, usa este enlace personal (no lo compartas):
                %s
                """.formatted(reg.firstName(), details(slot), manageLink(reg)) + SIGNATURE;
        afterCommit(reg.email(), "Inscripción confirmada: examen del " + times.shortDate(slot.startsAt()), body);
    }

    /** The teacher changed the date, time or classroom of the student's slot. */
    public void sendSlotChanged(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Hola, %s:

                Ha cambiado la información de tu examen. Estos son los datos actualizados:

                %s
                Si con este cambio no puedes asistir, usa tu enlace personal para cambiar de fecha o cancelar:
                %s
                """.formatted(reg.firstName(), details(slot), manageLink(reg)) + SIGNATURE;
        afterCommit(reg.email(), "Cambios en tu examen del " + times.shortDate(slot.startsAt()), body);
    }

    /** The teacher deleted the student's (upcoming) slot. */
    public void sendSlotCancelled(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Hola, %s:

                El siguiente examen se ha cancelado y tu inscripción ya no es válida:

                %s
                Puedes inscribirte en otra fecha disponible aquí:
                %s
                """.formatted(reg.firstName(), details(slot), examsPage()) + SIGNATURE;
        afterCommit(reg.email(), "Examen cancelado: " + times.shortDate(slot.startsAt()), body);
    }

    /** The student cancelled, or the teacher removed the registration. */
    public void sendRegistrationCancelled(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Hola, %s:

                Tu inscripción en este examen se ha cancelado:

                %s
                Si quieres, puedes inscribirte de nuevo en una fecha disponible aquí:
                %s
                """.formatted(reg.firstName(), details(slot), examsPage()) + SIGNATURE;
        afterCommit(reg.email(), "Inscripción cancelada: examen del " + times.shortDate(slot.startsAt()), body);
    }

    private String details(ExamSlot slot) {
        return """
                  Fecha: %s
                  Hora: %s (hora de Rumanía)
                  Aula: %s
                """.formatted(times.longDate(slot.startsAt()), times.time(slot.startsAt()), slot.classroom());
    }

    private String manageLink(ExamRegistration reg) {
        return baseUrl + "/examenes/gestionar/" + reg.manageToken();
    }

    private String examsPage() {
        return baseUrl + "/examenes";
    }

    private void afterCommit(String to, String subject, String body) {
        Runnable send = () -> sendQuietly(to, subject, body);
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    send.run();
                }
            });
            return;
        }
        send.run();
    }

    private void sendQuietly(String to, String subject, String text) {
        if (!mailEnabled) {
            log.debug("ExamEmailService — mail disabled, skipping \"{}\"", subject);
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(fromAddress);
            msg.setTo(to);
            msg.setSubject(subject);
            msg.setText(text);
            mailSender.send(msg);
        } catch (MailException | IllegalStateException e) {
            log.warn("ExamEmailService — failed to send \"{}\": {}", subject, e.getMessage());
        }
    }
}

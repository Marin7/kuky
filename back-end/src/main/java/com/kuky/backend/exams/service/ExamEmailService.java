package com.kuky.backend.exams.service;

import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.ExamSlot;
import com.kuky.backend.exams.model.RegistrationDetails;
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
 * Romanian plain-text emails to the university students of the exam zone. Every public method
 * only <em>schedules</em> the send: it runs after the surrounding transaction commits (a rolled-back registration never
 * emails) and each send is logged-and-swallowed, so it can never fail the request (FR-007).
 */
@Service
public class ExamEmailService {

    private static final Logger log = LoggerFactory.getLogger(ExamEmailService.class);
    private static final String SIGNATURE = "\nToate cele bune,\nPaula — Destino: Español\n";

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
                Bună, %s,

                Înscrierea ta la examen este confirmată.

                %s%s
                Dacă trebuie să anulezi înscrierea sau să alegi altă dată, folosește acest link personal (nu-l trimite altcuiva):
                %s
                """.formatted(reg.firstName(), details(slot), studentDetails(reg.details()), manageLink(reg))
                + SIGNATURE;
        afterCommit(reg.email(), "Înscriere confirmată: examenul din " + times.shortDate(slot.startsAt()), body);
    }

    /** The teacher changed the date, time or classroom of the student's slot. */
    public void sendSlotChanged(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Bună, %s,

                Informațiile despre examenul tău s-au schimbat. Iată datele actualizate:

                %s
                Dacă după această schimbare nu mai poți participa, folosește linkul personal pentru a alege altă dată sau pentru a anula înscrierea:
                %s
                """.formatted(reg.firstName(), details(slot), manageLink(reg)) + SIGNATURE;
        afterCommit(reg.email(), "Modificări la examenul tău din " + times.shortDate(slot.startsAt()), body);
    }

    /** The teacher deleted the student's (upcoming) slot. */
    public void sendSlotCancelled(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Bună, %s,

                Următorul examen a fost anulat, iar înscrierea ta nu mai este valabilă:

                %s
                Te poți înscrie la o altă dată disponibilă aici:
                %s
                """.formatted(reg.firstName(), details(slot), examsPage()) + SIGNATURE;
        afterCommit(reg.email(), "Examen anulat: " + times.shortDate(slot.startsAt()), body);
    }

    /** The student cancelled, or the teacher removed the registration. */
    public void sendRegistrationCancelled(ExamRegistration reg, ExamSlot slot) {
        String body = """
                Bună, %s,

                Înscrierea ta la acest examen a fost anulată:

                %s
                Dacă dorești, te poți înscrie din nou la o dată disponibilă aici:
                %s
                """.formatted(reg.firstName(), details(slot), examsPage()) + SIGNATURE;
        afterCommit(reg.email(), "Înscriere anulată: examenul din " + times.shortDate(slot.startsAt()), body);
    }

    private String details(ExamSlot slot) {
        return """
                  Data: %s
                  Ora: %s (ora României)
                  Sala: %s
                """.formatted(times.longDate(slot.startsAt()), times.time(slot.startsAt()), slot.classroom());
    }

    /** What the student declared on the form; empty only for registrations older than V33_2. */
    private static String studentDetails(RegistrationDetails d) {
        if (d == null) {
            return "";
        }
        return """

                Datele tale:
                  Facultate: %s
                  Specializare: %s
                  An de studiu: %s
                  Tip examen: %s
                  Nivel: %s
                """.formatted(d.faculty(), d.specialization(), d.studyYear().label(), d.examType().label(),
                d.level().label());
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

package com.kuky.backend.exams.service;

import com.kuky.backend.exams.dto.AdminExamRegistrationResponse;
import com.kuky.backend.exams.dto.ExamSlotSummary;
import com.kuky.backend.exams.dto.OwnRegistrationResponse;
import com.kuky.backend.exams.dto.PublicExamSlotResponse;
import com.kuky.backend.exams.dto.RegisterRequest;
import com.kuky.backend.exams.dto.RegistrantRequest;
import com.kuky.backend.exams.dto.RegistrationConfirmationResponse;
import com.kuky.backend.exams.exception.ExamEmailAlreadyRegisteredException;
import com.kuky.backend.exams.exception.ExamRegistrationNotFoundException;
import com.kuky.backend.exams.exception.ExamSlotClosedException;
import com.kuky.backend.exams.exception.ExamSlotFullException;
import com.kuky.backend.exams.exception.ExamSlotNotFoundException;
import com.kuky.backend.exams.model.ExamLevel;
import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.ExamSlot;
import com.kuky.backend.exams.model.ExamType;
import com.kuky.backend.exams.model.RegistrationDetails;
import com.kuky.backend.exams.model.RegistrationSource;
import com.kuky.backend.exams.model.StudyYear;
import com.kuky.backend.exams.repository.ExamRegistrationRepository;
import com.kuky.backend.exams.repository.ExamSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Clock;
import java.util.Base64;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * Seat-taking and seat-releasing operations of the exam zone (public page, personal link,
 * teacher add/remove).
 *
 * <p>Concurrency (research R1/R2): every operation that takes a seat first takes the
 * email advisory lock, then the slot row lock(s), always in that order — a move locks both
 * slots in ascending id order. Under those locks the "slot started", "one upcoming seat per
 * email" and "capacity" checks and the write are atomic.
 */
@Service
@Transactional
public class ExamRegistrationService {

    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");
    private static final int MAX_NAME = 100;
    private static final int MAX_EMAIL = 254;
    private static final int MAX_DETAIL = 150;
    private static final SecureRandom RANDOM = new SecureRandom();

    private final ExamSlotRepository slotRepository;
    private final ExamRegistrationRepository registrationRepository;
    private final ExamEmailService emailService;
    private final ExamRegistrationRateLimiter rateLimiter;
    private final ExamTimes times;
    private final Clock clock;

    public ExamRegistrationService(ExamSlotRepository slotRepository,
                                   ExamRegistrationRepository registrationRepository,
                                   ExamEmailService emailService,
                                   ExamRegistrationRateLimiter rateLimiter,
                                   ExamTimes times,
                                   Clock clock) {
        this.slotRepository = slotRepository;
        this.registrationRepository = registrationRepository;
        this.emailService = emailService;
        this.rateLimiter = rateLimiter;
        this.times = times;
        this.clock = clock;
    }

    // ---- Public page ---------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<PublicExamSlotResponse> listUpcomingSlots() {
        return slotRepository.findUpcomingWithSeatsTaken(clock.instant()).stream()
                .map(s -> new PublicExamSlotResponse(s.slot().id(), times.date(s.slot().startsAt()),
                        times.time(s.slot().startsAt()), s.slot().startsAt(), s.slot().classroom(),
                        s.slot().capacity(), Math.max(0, s.slot().capacity() - s.seatsTaken())))
                .toList();
    }

    public RegistrationConfirmationResponse registerPublic(RegisterRequest request, String clientIp) {
        rateLimiter.consume(clientIp);
        Seat seat = takeSeat(request.slotId(), request.firstName(), request.lastName(), request.email(),
                details(request.faculty(), request.specialization(), request.studyYear(), request.examType(),
                        request.level()),
                RegistrationSource.PUBLIC);
        return new RegistrationConfirmationResponse(summary(seat.slot()), seat.registration().firstName(),
                seat.registration().lastName());
    }

    // ---- Personal management link -------------------------------------------------------

    @Transactional(readOnly = true)
    public OwnRegistrationResponse findOwn(String token) {
        ExamRegistration reg = registrationRepository.findByToken(token)
                .orElseThrow(ExamRegistrationNotFoundException::new);
        ExamSlot slot = slotRepository.findById(reg.slotId()).orElseThrow(ExamRegistrationNotFoundException::new);
        return own(reg, slot);
    }

    public void cancelOwn(String token) {
        ExamRegistration reg = lockedByToken(token);
        ExamSlot slot = slotRepository.lockById(reg.slotId()).orElseThrow(ExamRegistrationNotFoundException::new);
        if (!isUpcoming(slot)) {
            throw new ExamSlotClosedException();
        }
        registrationRepository.deleteById(reg.id());
        emailService.sendRegistrationCancelled(reg, slot);
    }

    public OwnRegistrationResponse moveOwn(String token, UUID targetSlotId, String clientIp) {
        rateLimiter.consume(clientIp);
        ExamRegistration reg = lockedByToken(token);
        if (reg.slotId().equals(targetSlotId)) {
            throw new IllegalArgumentException("Ya estás inscrito en este examen.");
        }
        // Both slot locks in ascending id order, so two opposite moves can't deadlock.
        UUID first = reg.slotId().compareTo(targetSlotId) < 0 ? reg.slotId() : targetSlotId;
        UUID second = first.equals(reg.slotId()) ? targetSlotId : reg.slotId();
        ExamSlot firstSlot = slotRepository.lockById(first).orElse(null);
        ExamSlot secondSlot = slotRepository.lockById(second).orElse(null);
        ExamSlot current = first.equals(reg.slotId()) ? firstSlot : secondSlot;
        ExamSlot target = first.equals(targetSlotId) ? firstSlot : secondSlot;
        if (current == null) {
            throw new ExamRegistrationNotFoundException();
        }
        if (target == null) {
            throw new ExamSlotNotFoundException();
        }
        if (!isUpcoming(current) || !isUpcoming(target)) {
            throw new ExamSlotClosedException();
        }
        if (registrationRepository.countBySlot(target.id()) >= target.capacity()) {
            throw new ExamSlotFullException();
        }
        registrationRepository.updateSlot(reg.id(), target.id());
        emailService.sendConfirmation(reg, target);
        return own(reg, target);
    }

    // ---- Teacher -------------------------------------------------------------------------

    public AdminExamRegistrationResponse addByAdmin(UUID slotId, RegistrantRequest request) {
        Seat seat = takeSeat(slotId, request.firstName(), request.lastName(), request.email(),
                details(request.faculty(), request.specialization(), request.studyYear(), request.examType(),
                        request.level()),
                RegistrationSource.ADMIN);
        return admin(seat.registration());
    }

    public void removeByAdmin(UUID registrationId) {
        ExamRegistration found = registrationRepository.findById(registrationId)
                .orElseThrow(ExamRegistrationNotFoundException::new);
        registrationRepository.lockEmail(found.email());
        ExamRegistration reg = registrationRepository.findById(registrationId)
                .orElseThrow(ExamRegistrationNotFoundException::new);
        ExamSlot slot = slotRepository.lockById(reg.slotId()).orElseThrow(ExamRegistrationNotFoundException::new);
        registrationRepository.deleteById(reg.id());
        if (isUpcoming(slot)) {
            emailService.sendRegistrationCancelled(reg, slot);
        }
    }

    @Transactional(readOnly = true)
    public List<AdminExamRegistrationResponse> listForSlot(UUID slotId) {
        return registrationsOf(slotId).stream().map(ExamRegistrationService::admin).toList();
    }

    @Transactional(readOnly = true)
    public List<ExamRegistration> registrationsOf(UUID slotId) {
        slotRepository.findById(slotId).orElseThrow(ExamSlotNotFoundException::new);
        return registrationRepository.findBySlotOrderedByName(slotId);
    }

    // ---- Core ----------------------------------------------------------------------------

    private record Seat(ExamRegistration registration, ExamSlot slot) {
    }

    private Seat takeSeat(UUID slotId, String firstName, String lastName, String email,
                          RegistrationDetails details, RegistrationSource source) {
        String first = name(firstName, "El nombre es obligatorio.",
                "El nombre no puede superar los 100 caracteres.");
        String last = name(lastName, "Los apellidos son obligatorios.",
                "Los apellidos no pueden superar los 100 caracteres.");
        String normalizedEmail = normalizeEmail(email);

        registrationRepository.lockEmail(normalizedEmail);
        ExamSlot slot = slotRepository.lockById(slotId).orElseThrow(ExamSlotNotFoundException::new);
        if (!isUpcoming(slot)) {
            throw new ExamSlotClosedException();
        }
        if (registrationRepository.existsUpcomingForEmail(normalizedEmail, clock.instant())) {
            throw new ExamEmailAlreadyRegisteredException();
        }
        if (registrationRepository.countBySlot(slot.id()) >= slot.capacity()) {
            throw new ExamSlotFullException();
        }
        ExamRegistration reg = registrationRepository.insert(slot.id(), first, last, normalizedEmail,
                details, newToken(), source);
        emailService.sendConfirmation(reg, slot);
        return new Seat(reg, slot);
    }

    /** Looks the registration up, takes its email lock, then re-reads it (it may have moved or gone). */
    private ExamRegistration lockedByToken(String token) {
        ExamRegistration found = registrationRepository.findByToken(token)
                .orElseThrow(ExamRegistrationNotFoundException::new);
        registrationRepository.lockEmail(found.email());
        return registrationRepository.findByToken(token).orElseThrow(ExamRegistrationNotFoundException::new);
    }

    private boolean isUpcoming(ExamSlot slot) {
        return slot.startsAt().isAfter(clock.instant());
    }

    private static String name(String value, String requiredMessage, String tooLongMessage) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException(requiredMessage);
        }
        if (trimmed.length() > MAX_NAME) {
            throw new IllegalArgumentException(tooLongMessage);
        }
        return trimmed;
    }

    /**
     * Trimmed, validated form details. Bean validation on both request records already rejects
     * blank or missing values; this is the service-level guard (same rule for public and teacher).
     */
    private static RegistrationDetails details(String faculty, String specialization, StudyYear studyYear,
                                               ExamType examType, ExamLevel level) {
        return new RegistrationDetails(
                detail(faculty, "Facultatea este obligatorie.",
                        "Facultatea poate avea cel mult 150 de caractere."),
                detail(specialization, "Specializarea este obligatorie.",
                        "Specializarea poate avea cel mult 150 de caractere."),
                required(studyYear, "Alege anul de studiu."),
                required(examType, "Alege tipul examenului."),
                required(level, "Alege nivelul examenului."));
    }

    private static String detail(String value, String requiredMessage, String tooLongMessage) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException(requiredMessage);
        }
        if (trimmed.length() > MAX_DETAIL) {
            throw new IllegalArgumentException(tooLongMessage);
        }
        return trimmed;
    }

    private static <T> T required(T value, String message) {
        if (value == null) {
            throw new IllegalArgumentException(message);
        }
        return value;
    }

    static String normalizeEmail(String email) {
        String normalized = email == null ? "" : email.strip().toLowerCase(Locale.ROOT);
        if (normalized.length() > MAX_EMAIL || !EMAIL.matcher(normalized).matches()) {
            throw new IllegalArgumentException("El correo electrónico no es válido.");
        }
        return normalized;
    }

    private static String newToken() {
        byte[] bytes = new byte[32];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private ExamSlotSummary summary(ExamSlot slot) {
        return new ExamSlotSummary(slot.id(), times.date(slot.startsAt()), times.time(slot.startsAt()),
                slot.classroom());
    }

    private OwnRegistrationResponse own(ExamRegistration reg, ExamSlot slot) {
        return new OwnRegistrationResponse(reg.firstName(), reg.lastName(), summary(slot), isUpcoming(slot));
    }

    private static AdminExamRegistrationResponse admin(ExamRegistration reg) {
        RegistrationDetails d = reg.details();
        return new AdminExamRegistrationResponse(reg.id(), reg.firstName(), reg.lastName(), reg.email(),
                d == null ? null : d.faculty(), d == null ? null : d.specialization(),
                d == null ? null : d.studyYear(), d == null ? null : d.examType(), d == null ? null : d.level(),
                reg.createdAt(), reg.source());
    }
}

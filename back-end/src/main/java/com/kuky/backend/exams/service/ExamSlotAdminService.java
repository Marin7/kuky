package com.kuky.backend.exams.service;

import com.kuky.backend.exams.dto.AdminExamSlotResponse;
import com.kuky.backend.exams.dto.ExamSlotRequest;
import com.kuky.backend.exams.exception.ExamCapacityBelowRegistrationsException;
import com.kuky.backend.exams.exception.ExamSlotNotFoundException;
import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.ExamSlot;
import com.kuky.backend.exams.repository.ExamRegistrationRepository;
import com.kuky.backend.exams.repository.ExamSlotRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

/** Teacher-side management of exam slots (FR-014 – FR-018). */
@Service
@Transactional
public class ExamSlotAdminService {

    /** Slots (and their registrations) are purged this many days after their local date (FR-022a). */
    public static final int RETENTION_DAYS = 90;

    private final ExamSlotRepository slotRepository;
    private final ExamRegistrationRepository registrationRepository;
    private final ExamEmailService emailService;
    private final ExamTimes times;
    private final Clock clock;

    public ExamSlotAdminService(ExamSlotRepository slotRepository,
                                ExamRegistrationRepository registrationRepository,
                                ExamEmailService emailService,
                                ExamTimes times,
                                Clock clock) {
        this.slotRepository = slotRepository;
        this.registrationRepository = registrationRepository;
        this.emailService = emailService;
        this.times = times;
        this.clock = clock;
    }

    /** Upcoming slots first (soonest first), then past slots (most recent first). */
    @Transactional(readOnly = true)
    public List<AdminExamSlotResponse> list() {
        Instant now = clock.instant();
        List<AdminExamSlotResponse> upcoming = new ArrayList<>();
        List<AdminExamSlotResponse> past = new ArrayList<>();
        for (ExamSlotRepository.SlotWithCount s : slotRepository.findAllWithSeatsTaken()) {
            AdminExamSlotResponse dto = toDto(s.slot(), s.seatsTaken(), now);
            (dto.upcoming() ? upcoming : past).add(dto);
        }
        past.sort(Comparator.comparing(AdminExamSlotResponse::startsAt).reversed());
        upcoming.addAll(past);
        return upcoming;
    }

    @Transactional(readOnly = true)
    public AdminExamSlotResponse get(UUID id) {
        ExamSlot slot = slotRepository.findById(id).orElseThrow(ExamSlotNotFoundException::new);
        return toDto(slot, registrationRepository.countBySlot(id), clock.instant());
    }

    public AdminExamSlotResponse create(ExamSlotRequest request) {
        Instant startsAt = times.toInstant(request.date(), request.time());
        if (!startsAt.isAfter(clock.instant())) {
            throw new IllegalArgumentException("La fecha y la hora del examen deben ser futuras.");
        }
        ExamSlot slot = slotRepository.insert(startsAt, classroom(request.classroom()), request.capacity());
        return toDto(slot, 0, clock.instant());
    }

    public AdminExamSlotResponse update(UUID id, ExamSlotRequest request) {
        ExamSlot before = slotRepository.lockById(id).orElseThrow(ExamSlotNotFoundException::new);
        Instant startsAt = times.toInstant(request.date(), request.time());
        boolean timeChanged = !startsAt.equals(before.startsAt());
        // Past slots stay editable; only moving a date/time into the past is refused (FR-015).
        if (timeChanged && !startsAt.isAfter(clock.instant())) {
            throw new IllegalArgumentException("La nueva fecha y hora del examen deben ser futuras.");
        }
        int seatsTaken = registrationRepository.countBySlot(id);
        if (request.capacity() < seatsTaken) {
            throw new ExamCapacityBelowRegistrationsException(seatsTaken);
        }
        String classroom = classroom(request.classroom());
        ExamSlot after = slotRepository.update(id, startsAt, classroom, request.capacity());
        if ((timeChanged || !classroom.equals(before.classroom())) && seatsTaken > 0) {
            for (ExamRegistration reg : registrationRepository.findBySlotOrderedByName(id)) {
                emailService.sendSlotChanged(reg, after);
            }
        }
        return toDto(after, seatsTaken, clock.instant());
    }

    public void delete(UUID id) {
        ExamSlot slot = slotRepository.lockById(id).orElseThrow(ExamSlotNotFoundException::new);
        List<ExamRegistration> registrants = slot.startsAt().isAfter(clock.instant())
                ? registrationRepository.findBySlotOrderedByName(id)
                : List.of();
        slotRepository.delete(id);
        for (ExamRegistration reg : registrants) {
            emailService.sendSlotCancelled(reg, slot);
        }
    }

    private AdminExamSlotResponse toDto(ExamSlot slot, int seatsTaken, Instant now) {
        boolean upcoming = slot.startsAt().isAfter(now);
        String purgeOn = upcoming ? null : times.localDate(slot.startsAt()).plusDays(RETENTION_DAYS).toString();
        return new AdminExamSlotResponse(slot.id(), times.date(slot.startsAt()), times.time(slot.startsAt()),
                slot.startsAt(), slot.classroom(), slot.capacity(), seatsTaken, upcoming, purgeOn);
    }

    private static String classroom(String value) {
        String trimmed = value == null ? "" : value.strip();
        if (trimmed.isEmpty()) {
            throw new IllegalArgumentException("El aula es obligatoria.");
        }
        return trimmed;
    }
}

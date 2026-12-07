package com.kuky.backend.exams;

import com.kuky.backend.exams.repository.ExamSlotRepository;
import com.kuky.backend.exams.service.ExamPurgeScheduler;
import com.kuky.backend.exams.service.ExamTimes;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** FR-022a: slots and their registrations are deleted 90 days after the slot's date. */
class ExamPurgeSchedulerIntegrationTest extends ExamIntegrationTestSupport {

    private static final ZoneId BUCHAREST = ZoneId.of("Europe/Bucharest");

    @Autowired
    private ExamSlotRepository slotRepository;

    @Autowired
    private ExamTimes times;

    @Test
    void purgesSlotsDatedNinetyOrMoreDaysAgo() {
        LocalDate today = LocalDate.of(2027, 6, 15);
        Clock clock = Clock.fixed(today.atTime(3, 30).atZone(BUCHAREST).toInstant(), BUCHAREST);
        // 23:30 local on the day exactly 90 days ago is still "dated 90 days ago".
        UUID ninetyOne = insertSlot(at(today.minusDays(91), 9, 0), 5);
        UUID ninety = insertSlot(at(today.minusDays(90), 23, 30), 5);
        UUID eightyNine = insertSlot(at(today.minusDays(89), 0, 0), 5);
        insertRegistration(ninety, "Ana", "Pérez", "ana@example.com");
        insertRegistration(eightyNine, "Bob", "Pop", "bob@example.com");

        new ExamPurgeScheduler(slotRepository, times, clock).purgeExpired();

        assertThat(slotExists(ninetyOne)).isFalse();
        assertThat(slotExists(ninety)).isFalse();
        assertThat(slotExists(eightyNine)).isTrue();
        assertThat(seatsTaken(ninety)).isZero();
        assertThat(seatsTaken(eightyNine)).isEqualTo(1);
    }

    private static java.time.Instant at(LocalDate date, int hour, int minute) {
        return ZonedDateTime.of(date, LocalTime.of(hour, minute), BUCHAREST).toInstant();
    }

    private boolean slotExists(UUID id) {
        return Boolean.TRUE.equals(jdbc.queryForObject("SELECT EXISTS (SELECT 1 FROM exam_slots WHERE id = ?)",
                Boolean.class, id));
    }
}

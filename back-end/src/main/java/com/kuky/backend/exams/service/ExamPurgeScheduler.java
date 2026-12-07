package com.kuky.backend.exams.service;

import com.kuky.backend.exams.repository.ExamSlotRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;

/**
 * Deletes exam slots, with their registrations (cascade), once {@value ExamSlotAdminService#RETENTION_DAYS}
 * days have passed since the slot's Romanian local date (FR-022a). Sends no emails.
 */
@Component
public class ExamPurgeScheduler {

    private static final Logger log = LoggerFactory.getLogger(ExamPurgeScheduler.class);

    private final ExamSlotRepository slotRepository;
    private final ExamTimes times;
    private final Clock clock;

    public ExamPurgeScheduler(ExamSlotRepository slotRepository, ExamTimes times, Clock clock) {
        this.slotRepository = slotRepository;
        this.times = times;
        this.clock = clock;
    }

    @Scheduled(cron = "0 30 3 * * *", zone = "Europe/Bucharest")
    @Transactional
    public void purgeExpired() {
        // A slot dated D is purged from D + 90 days on, i.e. every slot whose local date is
        // <= today − 90 days: those starting before the beginning of (today − 89 days).
        LocalDate today = LocalDate.now(clock.withZone(times.zone()));
        Instant cutoff = today.minusDays(ExamSlotAdminService.RETENTION_DAYS - 1L)
                .atStartOfDay(times.zone()).toInstant();
        int deleted = slotRepository.deleteStartingBefore(cutoff);
        if (deleted > 0) {
            log.info("Purged {} exam slot(s) dated on or before {}", deleted,
                    today.minusDays(ExamSlotAdminService.RETENTION_DAYS));
        }
    }
}

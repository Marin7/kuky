package com.kuky.backend.exams;

import com.kuky.backend.exams.dto.RegisterRequest;
import com.kuky.backend.exams.exception.ExamEmailAlreadyRegisteredException;
import com.kuky.backend.exams.exception.ExamSlotFullException;
import com.kuky.backend.exams.model.ExamLevel;
import com.kuky.backend.exams.model.ExamType;
import com.kuky.backend.exams.model.StudyYear;
import com.kuky.backend.exams.service.ExamRegistrationService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * SC-002 / FR-008 / FR-010: seats and one-seat-per-email hold under concurrent submissions.
 * Calls the service from many threads at once, each with its own client address so the
 * rate limit doesn't interfere.
 */
class ExamCapacityConcurrencyIntegrationTest extends ExamIntegrationTestSupport {

    @Autowired
    private ExamRegistrationService service;

    @Test
    void fiftyParallelRegistrationsForThirtySeatsYieldExactlyThirty() throws Exception {
        UUID slot = insertSlot(Instant.now().plus(1, ChronoUnit.DAYS), 30);

        List<String> outcomes = runConcurrently(50, i -> () -> {
            try {
                service.registerPublic(request(slot, "S" + i, "Concurrent", "student" + i + "@example.com"),
                        "10.0.0." + i);
                return "OK";
            } catch (ExamSlotFullException e) {
                return "FULL";
            }
        });

        assertThat(outcomes).filteredOn("OK"::equals).hasSize(30);
        assertThat(outcomes).filteredOn("FULL"::equals).hasSize(20);
        assertThat(seatsTaken(slot)).isEqualTo(30);
    }

    @Test
    void sameEmailSubmittedInParallelForDifferentSlotsGetsOneSeat() throws Exception {
        List<UUID> slots = new ArrayList<>();
        for (int i = 0; i < 5; i++) {
            slots.add(insertSlot(Instant.now().plus(1 + i, ChronoUnit.DAYS), 10));
        }

        List<String> outcomes = runConcurrently(5, i -> () -> {
            try {
                service.registerPublic(request(slots.get(i), "Ana", "Pérez", "ana@example.com"),
                        "10.0.1." + i);
                return "OK";
            } catch (ExamEmailAlreadyRegisteredException e) {
                return "DUPLICATE";
            }
        });

        assertThat(outcomes).filteredOn("OK"::equals).hasSize(1);
        assertThat(outcomes).filteredOn("DUPLICATE"::equals).hasSize(4);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM exam_registrations WHERE email = 'ana@example.com'",
                Integer.class)).isEqualTo(1);
    }

    private interface TaskFactory {
        Callable<String> create(int index);
    }

    private static List<String> runConcurrently(int count, TaskFactory factory) throws Exception {
        ExecutorService pool = Executors.newFixedThreadPool(count);
        CountDownLatch start = new CountDownLatch(1);
        try {
            List<Future<String>> futures = new ArrayList<>();
            for (int i = 0; i < count; i++) {
                Callable<String> task = factory.create(i);
                futures.add(pool.submit(() -> {
                    start.await();
                    return task.call();
                }));
            }
            start.countDown();
            List<String> results = new ArrayList<>();
            for (Future<String> f : futures) {
                results.add(f.get(60, TimeUnit.SECONDS));
            }
            return results;
        } finally {
            pool.shutdownNow();
        }
    }

    private static RegisterRequest request(UUID slot, String first, String last, String email) {
        return new RegisterRequest(slot, first, last, email, "Litere", "Limbi moderne aplicate",
                StudyYear.LICENTA_1, ExamType.L1, ExamLevel.A2);
    }
}

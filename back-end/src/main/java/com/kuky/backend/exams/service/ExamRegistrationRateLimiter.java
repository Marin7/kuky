package com.kuky.backend.exams.service;

import com.kuky.backend.auth.exception.RateLimitException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Sliding-window throttle for the public exam registration and move endpoints (FR-012).
 * In-memory and single-instance, like {@code LoginRateLimiter}; IPs whose window has emptied
 * are dropped so an open page can't grow the map without bound.
 */
@Component
public class ExamRegistrationRateLimiter {

    private static final int SWEEP_EVERY = 100;

    private final ConcurrentHashMap<String, Deque<Long>> attempts = new ConcurrentHashMap<>();
    private final AtomicInteger calls = new AtomicInteger();
    private final Clock clock;
    private final int maxAttempts;
    private final long windowMs;

    public ExamRegistrationRateLimiter(Clock clock,
                                       @Value("${app.exams.rate-limit.max-attempts:10}") int maxAttempts,
                                       @Value("${app.exams.rate-limit.window:PT1H}") Duration window) {
        this.clock = clock;
        this.maxAttempts = maxAttempts;
        this.windowMs = window.toMillis();
    }

    /** Records an attempt from {@code ip}, or throws {@link RateLimitException} once over the limit. */
    public void consume(String ip) {
        long now = clock.millis();
        boolean[] allowed = {false};
        attempts.compute(ip, (key, timestamps) -> {
            Deque<Long> q = timestamps == null ? new ArrayDeque<>() : timestamps;
            prune(q, now);
            if (q.size() < maxAttempts) {
                q.addLast(now);
                allowed[0] = true;
            }
            return q.isEmpty() ? null : q;
        });
        if (calls.incrementAndGet() % SWEEP_EVERY == 0) {
            sweep(now);
        }
        if (!allowed[0]) {
            throw new RateLimitException("Demasiados intentos. Inténtalo más tarde.");
        }
    }

    /** Clears all state. For tests: the limiter is a singleton shared by the whole context. */
    public void reset() {
        attempts.clear();
    }

    private void sweep(long now) {
        for (String key : attempts.keySet()) {
            attempts.computeIfPresent(key, (k, q) -> {
                prune(q, now);
                return q.isEmpty() ? null : q;
            });
        }
    }

    private void prune(Deque<Long> q, long now) {
        long windowStart = now - windowMs;
        while (!q.isEmpty() && q.peekFirst() <= windowStart) {
            q.pollFirst();
        }
    }
}

package com.kuky.backend.exams.service;

import com.kuky.backend.config.SchedulingProperties;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.Locale;

/**
 * Exams happen in a classroom in Romania, so their wall-clock time is the truth (FR-025).
 * The API speaks local {@code date} + {@code time}; this converts to/from stored instants and
 * formats the Romanian strings used in the students' emails. Browsers never convert exam times.
 */
@Component
public class ExamTimes {

    private static final Locale ROMANIAN = Locale.forLanguageTag("ro-RO");
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm");
    private static final DateTimeFormatter LONG_DATE = DateTimeFormatter.ofPattern("EEEE, d MMMM yyyy", ROMANIAN);
    private static final DateTimeFormatter SHORT_DATE = DateTimeFormatter.ofPattern("d.MM.yyyy");

    private final ZoneId zone;

    public ExamTimes(SchedulingProperties props) {
        this.zone = ZoneId.of(props.getScheduling().getTeacherTimezone());
    }

    public ZoneId zone() {
        return zone;
    }

    public Instant toInstant(LocalDate date, String time) {
        try {
            return date.atTime(LocalTime.parse(time, TIME)).atZone(zone).toInstant();
        } catch (DateTimeParseException e) {
            throw new IllegalArgumentException("La hora debe tener el formato HH:mm.");
        }
    }

    public LocalDate localDate(Instant instant) {
        return instant.atZone(zone).toLocalDate();
    }

    /** {@code YYYY-MM-DD} as sent to the front-end. */
    public String date(Instant instant) {
        return localDate(instant).toString();
    }

    /** {@code HH:mm} as sent to the front-end. */
    public String time(Instant instant) {
        return TIME.format(instant.atZone(zone));
    }

    /** e.g. "miercuri, 20 ianuarie 2027". */
    public String longDate(Instant instant) {
        return LONG_DATE.format(instant.atZone(zone));
    }

    /** e.g. "20.01.2027", for email subjects. */
    public String shortDate(Instant instant) {
        return SHORT_DATE.format(instant.atZone(zone));
    }
}

package com.kuky.backend.exams.repository;

import com.kuky.backend.exams.model.ExamLevel;
import com.kuky.backend.exams.model.ExamRegistration;
import com.kuky.backend.exams.model.ExamType;
import com.kuky.backend.exams.model.RegistrationDetails;
import com.kuky.backend.exams.model.RegistrationSource;
import com.kuky.backend.exams.model.StudyYear;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Repository
public class ExamRegistrationRepository {

    private static final RowMapper<ExamRegistration> MAPPER = (rs, rowNum) -> new ExamRegistration(
            rs.getObject("id", UUID.class),
            rs.getObject("slot_id", UUID.class),
            rs.getString("first_name"),
            rs.getString("last_name"),
            rs.getString("email"),
            details(rs),
            rs.getString("manage_token"),
            RegistrationSource.valueOf(rs.getString("source")),
            rs.getTimestamp("created_at").toInstant());

    private static RegistrationDetails details(ResultSet rs) throws SQLException {
        String studyYear = rs.getString("study_year");
        if (studyYear == null) {
            return null;
        }
        return new RegistrationDetails(rs.getString("faculty"), rs.getString("specialization"),
                StudyYear.valueOf(studyYear), ExamType.valueOf(rs.getString("exam_type")),
                ExamLevel.valueOf(rs.getString("exam_level")));
    }

    private final NamedParameterJdbcTemplate jdbc;

    public ExamRegistrationRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    /**
     * Transaction-scoped advisory lock on a normalised email: concurrent registrations or moves
     * for the same address run one at a time, so "one upcoming seat per email" can be checked
     * and then inserted without a race. Always taken before any slot row lock.
     */
    public void lockEmail(String email) {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended(:key, 0))",
                Map.of("key", "exam-email:" + email), rs -> null);
    }

    public ExamRegistration insert(UUID slotId, String firstName, String lastName, String email,
                                   RegistrationDetails details, String manageToken, RegistrationSource source) {
        return jdbc.queryForObject("""
                INSERT INTO exam_registrations (slot_id, first_name, last_name, email, faculty, specialization,
                                                study_year, exam_type, exam_level, manage_token, source)
                VALUES (:slotId, :firstName, :lastName, :email, :faculty, :specialization,
                        :studyYear, :examType, :level, :token, :source)
                RETURNING *
                """, new MapSqlParameterSource()
                .addValue("slotId", slotId)
                .addValue("firstName", firstName)
                .addValue("lastName", lastName)
                .addValue("email", email)
                .addValue("faculty", details == null ? null : details.faculty())
                .addValue("specialization", details == null ? null : details.specialization())
                .addValue("studyYear", details == null ? null : details.studyYear().name())
                .addValue("examType", details == null ? null : details.examType().name())
                .addValue("level", details == null ? null : details.level().name())
                .addValue("token", manageToken)
                .addValue("source", source.name()), MAPPER);
    }

    public int countBySlot(UUID slotId) {
        Integer count = jdbc.queryForObject("SELECT COUNT(*) FROM exam_registrations WHERE slot_id = :slotId",
                Map.of("slotId", slotId), Integer.class);
        return count == null ? 0 : count;
    }

    public Optional<ExamRegistration> findByToken(String token) {
        return jdbc.query("SELECT * FROM exam_registrations WHERE manage_token = :token",
                Map.of("token", token), MAPPER).stream().findFirst();
    }

    public Optional<ExamRegistration> findById(UUID id) {
        return jdbc.query("SELECT * FROM exam_registrations WHERE id = :id", Map.of("id", id), MAPPER)
                .stream().findFirst();
    }

    public List<ExamRegistration> findBySlotOrderedByName(UUID slotId) {
        return jdbc.query("""
                SELECT * FROM exam_registrations WHERE slot_id = :slotId
                ORDER BY lower(last_name), lower(first_name), created_at
                """, Map.of("slotId", slotId), MAPPER);
    }

    public boolean existsUpcomingForEmail(String email, Instant now) {
        Boolean exists = jdbc.queryForObject("""
                SELECT EXISTS (
                    SELECT 1 FROM exam_registrations r JOIN exam_slots s ON s.id = r.slot_id
                    WHERE r.email = :email AND s.starts_at > :now
                )
                """, Map.of("email", email, "now", Timestamp.from(now)), Boolean.class);
        return Boolean.TRUE.equals(exists);
    }

    public void updateSlot(UUID id, UUID newSlotId) {
        jdbc.update("UPDATE exam_registrations SET slot_id = :slotId WHERE id = :id",
                Map.of("id", id, "slotId", newSlotId));
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM exam_registrations WHERE id = :id", Map.of("id", id));
    }
}

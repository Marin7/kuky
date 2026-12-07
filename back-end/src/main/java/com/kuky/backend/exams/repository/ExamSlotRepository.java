package com.kuky.backend.exams.repository;

import com.kuky.backend.exams.model.ExamSlot;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Repository
public class ExamSlotRepository {

    /** A slot plus the number of registrations it currently holds. */
    public record SlotWithCount(ExamSlot slot, int seatsTaken) {
    }

    private static final String WITH_COUNT = """
            SELECT s.*, (SELECT COUNT(*) FROM exam_registrations r WHERE r.slot_id = s.id) AS seats_taken
            FROM exam_slots s
            """;

    private static final RowMapper<ExamSlot> SLOT_MAPPER = (rs, rowNum) -> new ExamSlot(
            rs.getObject("id", UUID.class),
            rs.getTimestamp("starts_at").toInstant(),
            rs.getString("classroom"),
            rs.getInt("capacity"),
            rs.getTimestamp("created_at").toInstant(),
            rs.getTimestamp("updated_at").toInstant());

    private static final RowMapper<SlotWithCount> WITH_COUNT_MAPPER = (rs, rowNum) ->
            new SlotWithCount(SLOT_MAPPER.mapRow(rs, rowNum), rs.getInt("seats_taken"));

    private final NamedParameterJdbcTemplate jdbc;

    public ExamSlotRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public ExamSlot insert(Instant startsAt, String classroom, int capacity) {
        return jdbc.queryForObject("""
                INSERT INTO exam_slots (starts_at, classroom, capacity)
                VALUES (:startsAt, :classroom, :capacity)
                RETURNING *
                """, new MapSqlParameterSource()
                .addValue("startsAt", Timestamp.from(startsAt))
                .addValue("classroom", classroom)
                .addValue("capacity", capacity), SLOT_MAPPER);
    }

    public ExamSlot update(UUID id, Instant startsAt, String classroom, int capacity) {
        return jdbc.queryForObject("""
                UPDATE exam_slots
                SET starts_at = :startsAt, classroom = :classroom, capacity = :capacity, updated_at = now()
                WHERE id = :id
                RETURNING *
                """, new MapSqlParameterSource()
                .addValue("id", id)
                .addValue("startsAt", Timestamp.from(startsAt))
                .addValue("classroom", classroom)
                .addValue("capacity", capacity), SLOT_MAPPER);
    }

    public void delete(UUID id) {
        jdbc.update("DELETE FROM exam_slots WHERE id = :id", Map.of("id", id));
    }

    public Optional<ExamSlot> findById(UUID id) {
        return jdbc.query("SELECT * FROM exam_slots WHERE id = :id", Map.of("id", id), SLOT_MAPPER)
                .stream().findFirst();
    }

    /** Row lock that serialises every seat-taking or capacity-changing operation on the slot. */
    public Optional<ExamSlot> lockById(UUID id) {
        return jdbc.query("SELECT * FROM exam_slots WHERE id = :id FOR UPDATE", Map.of("id", id), SLOT_MAPPER)
                .stream().findFirst();
    }

    public List<SlotWithCount> findUpcomingWithSeatsTaken(Instant now) {
        return jdbc.query(WITH_COUNT + " WHERE s.starts_at > :now ORDER BY s.starts_at",
                Map.of("now", Timestamp.from(now)), WITH_COUNT_MAPPER);
    }

    public List<SlotWithCount> findAllWithSeatsTaken() {
        return jdbc.query(WITH_COUNT + " ORDER BY s.starts_at", Map.of(), WITH_COUNT_MAPPER);
    }

    /** Purge: deletes slots (and, by cascade, their registrations) starting before {@code cutoff}. */
    public int deleteStartingBefore(Instant cutoff) {
        return jdbc.update("DELETE FROM exam_slots WHERE starts_at < :cutoff",
                Map.of("cutoff", Timestamp.from(cutoff)));
    }
}

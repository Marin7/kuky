package com.kuky.backend.units.repository;

import com.kuky.backend.units.model.Unit;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

@Repository
public class UnitRepository {

    private static final UUID NO_UNIT = new UUID(0L, 0L);

    private final NamedParameterJdbcTemplate jdbc;

    public UnitRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final RowMapper<Unit> MAPPER = (rs, n) -> new Unit(
            rs.getObject("id", UUID.class),
            rs.getString("course_id"),
            rs.getString("title"),
            rs.getString("description"),
            rs.getInt("display_order"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    public List<Unit> findByCourse(String courseId) {
        return jdbc.query("SELECT * FROM units WHERE course_id = :c ORDER BY display_order",
                Map.of("c", courseId), MAPPER);
    }

    public Optional<Unit> findById(UUID id) {
        return jdbc.query("SELECT * FROM units WHERE id = :id", Map.of("id", id), MAPPER)
                .stream().findFirst();
    }

    /** Row lock on the (never-written) course row: serialises concurrent unit mutations per course. */
    public void lockCourse(String courseId) {
        jdbc.query("SELECT id FROM courses WHERE id = :id FOR UPDATE",
                Map.of("id", courseId), (rs, n) -> rs.getString(1));
    }

    /** Row lock on one unit: serialises concurrent lesson mutations within it. */
    public void lockUnit(UUID unitId) {
        jdbc.query("SELECT id FROM units WHERE id = :id FOR UPDATE",
                Map.of("id", unitId), (rs, n) -> rs.getString(1));
    }

    public int countByCourse(String courseId) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM units WHERE course_id = :c",
                Map.of("c", courseId), Integer.class);
        return n == null ? 0 : n;
    }

    /** Case-insensitive title check within a course, ignoring {@code excludeId} (null = none). */
    public boolean existsTitleInCourse(String courseId, String title, UUID excludeId) {
        Boolean exists = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM units WHERE course_id = :c "
                        + "AND lower(title) = lower(:t) AND id <> :ex)",
                new MapSqlParameterSource()
                        .addValue("c", courseId)
                        .addValue("t", title)
                        .addValue("ex", excludeId == null ? NO_UNIT : excludeId),
                Boolean.class);
        return Boolean.TRUE.equals(exists);
    }

    public Unit insert(String courseId, String title, String description, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO units (course_id, title, description, display_order) "
                        + "VALUES (:c, :t, :d, :o) RETURNING *",
                new MapSqlParameterSource()
                        .addValue("c", courseId)
                        .addValue("t", title)
                        .addValue("d", description)
                        .addValue("o", displayOrder),
                MAPPER);
    }

    public void updateText(UUID id, String title, String description) {
        jdbc.update("UPDATE units SET title = :t, description = :d, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource()
                        .addValue("t", title)
                        .addValue("d", description)
                        .addValue("id", id));
    }

    public void setCourseAndOrder(UUID id, String courseId, int displayOrder) {
        jdbc.update("UPDATE units SET course_id = :c, display_order = :o, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource()
                        .addValue("c", courseId)
                        .addValue("o", displayOrder)
                        .addValue("id", id));
    }

    public void setOrder(UUID id, int displayOrder) {
        jdbc.update("UPDATE units SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource().addValue("o", displayOrder).addValue("id", id));
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM units WHERE id = :id", Map.of("id", id));
    }
}

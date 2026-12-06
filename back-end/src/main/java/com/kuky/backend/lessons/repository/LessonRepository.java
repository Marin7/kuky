package com.kuky.backend.lessons.repository;

import com.kuky.backend.lessons.model.Lesson;
import com.kuky.backend.lessons.model.LessonKind;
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
public class LessonRepository {

    private static final UUID NO_LESSON = new UUID(0L, 0L);

    private final NamedParameterJdbcTemplate jdbc;

    public LessonRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final RowMapper<Lesson> MAPPER = (rs, n) -> new Lesson(
            rs.getObject("id", UUID.class),
            rs.getObject("unit_id", UUID.class),
            rs.getString("title"),
            rs.getString("description"),
            LessonKind.valueOf(rs.getString("kind")),
            rs.getInt("display_order"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    /** Every lesson, grouped by unit and in position order (the admin tab groups client-side). */
    public List<Lesson> findAll() {
        return jdbc.query("SELECT * FROM lessons ORDER BY unit_id, display_order", Map.of(), MAPPER);
    }

    public List<Lesson> findByUnit(UUID unitId) {
        return jdbc.query("SELECT * FROM lessons WHERE unit_id = :u ORDER BY display_order",
                Map.of("u", unitId), MAPPER);
    }

    public Optional<Lesson> findById(UUID id) {
        return jdbc.query("SELECT * FROM lessons WHERE id = :id", Map.of("id", id), MAPPER)
                .stream().findFirst();
    }

    /**
     * The first lesson after position {@code displayOrder} in the unit that has at least one published page —
     * where "Continuar" leads after a lesson's last page (spec 078). Empty lessons are skipped.
     */
    public Optional<UUID> findNextNonEmptyLessonId(UUID unitId, int displayOrder) {
        return jdbc.query(
                "SELECT l.id FROM lessons l WHERE l.unit_id = :u AND l.display_order > :o "
                        + "AND EXISTS (SELECT 1 FROM lesson_pages p WHERE p.lesson_id = l.id AND p.published_at IS NOT NULL) "
                        + "ORDER BY l.display_order LIMIT 1",
                Map.of("u", unitId, "o", displayOrder),
                (rs, n) -> rs.getObject("id", UUID.class)).stream().findFirst();
    }

    /** Row lock serialising page mutations of one lesson (limit and positions stay consistent). */
    public void lockLesson(UUID lessonId) {
        jdbc.query("SELECT id FROM lessons WHERE id = :id FOR UPDATE", Map.of("id", lessonId),
                (rs, n) -> rs.getObject("id", UUID.class));
    }

    public int countByUnit(UUID unitId) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM lessons WHERE unit_id = :u",
                Map.of("u", unitId), Integer.class);
        return n == null ? 0 : n;
    }

    /** Case-insensitive title check within a unit, ignoring {@code excludeId} (null = none). */
    public boolean existsTitleInUnit(UUID unitId, String title, UUID excludeId) {
        Boolean exists = jdbc.queryForObject(
                "SELECT EXISTS (SELECT 1 FROM lessons WHERE unit_id = :u "
                        + "AND lower(title) = lower(:t) AND id <> :ex)",
                new MapSqlParameterSource()
                        .addValue("u", unitId)
                        .addValue("t", title)
                        .addValue("ex", excludeId == null ? NO_LESSON : excludeId),
                Boolean.class);
        return Boolean.TRUE.equals(exists);
    }

    public Lesson insert(UUID unitId, String title, String description, LessonKind kind,
                         int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO lessons (unit_id, title, description, kind, display_order) "
                        + "VALUES (:u, :t, :d, :k, :o) RETURNING *",
                new MapSqlParameterSource()
                        .addValue("u", unitId)
                        .addValue("t", title)
                        .addValue("d", description)
                        .addValue("k", kind.name())
                        .addValue("o", displayOrder),
                MAPPER);
    }

    public void updateText(UUID id, String title, String description) {
        jdbc.update("UPDATE lessons SET title = :t, description = :d, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource()
                        .addValue("t", title)
                        .addValue("d", description)
                        .addValue("id", id));
    }

    public void setUnitAndOrder(UUID id, UUID unitId, int displayOrder) {
        jdbc.update("UPDATE lessons SET unit_id = :u, display_order = :o, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource()
                        .addValue("u", unitId)
                        .addValue("o", displayOrder)
                        .addValue("id", id));
    }

    public void setOrder(UUID id, int displayOrder) {
        jdbc.update("UPDATE lessons SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource().addValue("o", displayOrder).addValue("id", id));
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM lessons WHERE id = :id", Map.of("id", id));
    }
}

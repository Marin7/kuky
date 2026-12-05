package com.kuky.backend.lessons.repository;

import com.kuky.backend.lessons.model.LessonPage;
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
public class LessonPageRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public LessonPageRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final RowMapper<LessonPage> MAPPER = (rs, n) -> new LessonPage(
            rs.getObject("id", UUID.class),
            rs.getObject("lesson_id", UUID.class),
            rs.getString("title"),
            rs.getString("description"),
            rs.getInt("display_order"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    public List<LessonPage> findByLesson(UUID lessonId) {
        return jdbc.query("SELECT * FROM lesson_pages WHERE lesson_id = :l ORDER BY display_order",
                Map.of("l", lessonId), MAPPER);
    }

    public Optional<LessonPage> findById(UUID id) {
        return jdbc.query("SELECT * FROM lesson_pages WHERE id = :id", Map.of("id", id), MAPPER)
                .stream().findFirst();
    }

    public int countByLesson(UUID lessonId) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM lesson_pages WHERE lesson_id = :l",
                Map.of("l", lessonId), Integer.class);
        return n == null ? 0 : n;
    }

    public LessonPage insert(UUID lessonId, String title, String description, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO lesson_pages (lesson_id, title, description, display_order) "
                        + "VALUES (:l, :t, :d, :o) RETURNING *",
                new MapSqlParameterSource()
                        .addValue("l", lessonId)
                        .addValue("t", title)
                        .addValue("d", description)
                        .addValue("o", displayOrder),
                MAPPER);
    }

    public void updateText(UUID id, String title, String description) {
        jdbc.update("UPDATE lesson_pages SET title = :t, description = :d, updated_at = now() "
                        + "WHERE id = :id",
                new MapSqlParameterSource()
                        .addValue("t", title)
                        .addValue("d", description)
                        .addValue("id", id));
    }

    /** Serializes block mutations on one page (limit and contiguous positions). */
    public void lockPage(UUID pageId) {
        jdbc.query("SELECT id FROM lesson_pages WHERE id = :id FOR UPDATE", Map.of("id", pageId),
                (rs, n) -> rs.getObject("id", UUID.class));
    }

    public void setOrder(UUID id, int displayOrder) {
        jdbc.update("UPDATE lesson_pages SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource().addValue("o", displayOrder).addValue("id", id));
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM lesson_pages WHERE id = :id", Map.of("id", id));
    }
}

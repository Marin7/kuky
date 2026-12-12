package com.kuky.backend.lessons.repository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.LessonPage;
import com.kuky.backend.lessons.model.PagePresentation;
import com.kuky.backend.lessons.model.VocabularyWord;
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
            rs.getObject("updated_at", OffsetDateTime.class).toInstant(),
            rs.getString("published_title"),
            rs.getString("published_description"),
            instantOrNull(rs.getObject("published_at", OffsetDateTime.class)),
            rs.getBoolean("has_unpublished_changes"),
            readWords(rs.getString("vocabulary")),
            readWords(rs.getString("published_vocabulary")),
            PagePresentation.valueOf(rs.getString("presentation")),
            PagePresentation.valueOf(rs.getString("published_presentation")));

    private static final ObjectMapper JSON = new ObjectMapper();
    private static final TypeReference<List<VocabularyWord>> WORDS = new TypeReference<>() {};

    private static List<VocabularyWord> readWords(String json) {
        if (json == null) {
            return List.of();
        }
        try {
            return List.copyOf(JSON.readValue(json, WORDS));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Invalid vocabulary JSON", e);
        }
    }

    private static String writeWords(List<VocabularyWord> words) {
        try {
            return JSON.writeValueAsString(words);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    private static java.time.Instant instantOrNull(OffsetDateTime t) {
        return t == null ? null : t.toInstant();
    }

    public List<LessonPage> findByLesson(UUID lessonId) {
        return jdbc.query("SELECT * FROM lesson_pages WHERE lesson_id = :l ORDER BY display_order",
                Map.of("l", lessonId), MAPPER);
    }

    /** The lesson's pages visitors can see (published at least once), in lesson order. */
    public List<LessonPage> findPublishedByLesson(UUID lessonId) {
        return jdbc.query("SELECT * FROM lesson_pages WHERE lesson_id = :l AND published_at IS NOT NULL "
                + "ORDER BY display_order", Map.of("l", lessonId), MAPPER);
    }

    /** Records that the page's draft was edited since the last publish or discard (spec 079). */
    public void markDraftChanged(UUID pageId) {
        jdbc.update("UPDATE lesson_pages SET has_unpublished_changes = true WHERE id = :id",
                Map.of("id", pageId));
    }

    /**
     * Publishes the draft title/description, vocabulary and presentation (the blocks are copied
     * separately).
     */
    public void publishText(UUID id) {
        jdbc.update("UPDATE lesson_pages SET published_title = title, published_description = description, "
                + "published_vocabulary = vocabulary, published_presentation = presentation, published_at = now(), has_unpublished_changes = false "
                + "WHERE id = :id", Map.of("id", id));
    }

    /** Resets the draft title/description, vocabulary and presentation to the published ones (discard). */
    public void restoreText(UUID id) {
        jdbc.update("UPDATE lesson_pages SET title = published_title, description = published_description, "
                + "vocabulary = published_vocabulary, presentation = published_presentation, has_unpublished_changes = false, updated_at = now() "
                + "WHERE id = :id", Map.of("id", id));
    }

    /** Sets the draft presentation (spec 085). */
    public void updatePresentation(UUID id, PagePresentation presentation) {
        jdbc.update("UPDATE lesson_pages SET presentation = :p, updated_at = now() WHERE id = :id",
                Map.of("p", presentation.name(), "id", id));
    }

    /** Replaces the draft vocabulary list (spec 084); the caller has normalized it. */
    public void updateVocabulary(UUID id, List<VocabularyWord> words) {
        jdbc.update("UPDATE lesson_pages SET vocabulary = CAST(:v AS jsonb), updated_at = now() WHERE id = :id",
                new MapSqlParameterSource().addValue("v", writeWords(words)).addValue("id", id));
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

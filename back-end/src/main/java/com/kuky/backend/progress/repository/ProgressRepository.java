package com.kuky.backend.progress.repository;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * Page completions (spec 078). Rows are only ever inserted (idempotently) or removed by the FK
 * cascades; every count is computed live over the current PUBLISHED lesson_pages (spec 079: never-published
 * pages do not exist for learners) → lessons → units chain,
 * so added, deleted and moved content is always reflected.
 */
@Repository
public class ProgressRepository {

    /** Page/total counts of one unit or lesson. */
    public record Count(UUID id, int completed, int total) {}

    /** One published page of a course, with its lesson and unit, as a row of the course outline. */
    public record OutlineRow(UUID unitId, String unitTitle, UUID lessonId, String lessonTitle, String lessonKind,
                             UUID pageId, String pageTitle, boolean completed) {}

    /** One published page of a course with its lesson and unit, without any account's completion. */
    public record PublishedOutlineRow(UUID unitId, String unitTitle, UUID lessonId, String lessonTitle,
                                      String lessonKind, UUID pageId, String pageTitle) {}

    private final NamedParameterJdbcTemplate jdbc;

    public ProgressRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public Optional<UUID> findUserId(String email) {
        return jdbc.query("SELECT id FROM users WHERE lower(email) = lower(:email)",
                Map.of("email", email), (rs, n) -> rs.getObject("id", UUID.class)).stream().findFirst();
    }

    /** Records the completion if it is new and returns the first completion moment either way. */
    public Instant markCompleted(UUID userId, UUID pageId) {
        MapSqlParameterSource p = new MapSqlParameterSource().addValue("u", userId).addValue("p", pageId);
        jdbc.update("INSERT INTO lesson_page_completions (user_id, lesson_page_id) VALUES (:u, :p) "
                + "ON CONFLICT (user_id, lesson_page_id) DO NOTHING", p);
        return jdbc.queryForObject("SELECT completed_at FROM lesson_page_completions "
                        + "WHERE user_id = :u AND lesson_page_id = :p", p,
                (rs, n) -> rs.getObject("completed_at", OffsetDateTime.class).toInstant());
    }

    /** Every unit of the course, in order, with its page total and this user's completed pages. */
    public List<Count> countByUnit(UUID userId, String courseId) {
        return jdbc.query(
                "SELECT un.id, count(p.id) AS total, count(c.lesson_page_id) AS completed "
                        + "FROM units un "
                        + "LEFT JOIN lessons l ON l.unit_id = un.id "
                        + "LEFT JOIN lesson_pages p ON p.lesson_id = l.id AND p.published_at IS NOT NULL "
                        + "LEFT JOIN lesson_page_completions c ON c.lesson_page_id = p.id AND c.user_id = :u "
                        + "WHERE un.course_id = :course "
                        + "GROUP BY un.id, un.display_order ORDER BY un.display_order",
                new MapSqlParameterSource().addValue("u", userId).addValue("course", courseId),
                (rs, n) -> new Count(rs.getObject("id", UUID.class), rs.getInt("completed"), rs.getInt("total")));
    }

    /** Every lesson of the unit, in order, with its page total and this user's completed pages. */
    public List<Count> countByLesson(UUID userId, UUID unitId) {
        return jdbc.query(
                "SELECT l.id, count(p.id) AS total, count(c.lesson_page_id) AS completed "
                        + "FROM lessons l "
                        + "LEFT JOIN lesson_pages p ON p.lesson_id = l.id AND p.published_at IS NOT NULL "
                        + "LEFT JOIN lesson_page_completions c ON c.lesson_page_id = p.id AND c.user_id = :u "
                        + "WHERE l.unit_id = :unit "
                        + "GROUP BY l.id, l.display_order ORDER BY l.display_order",
                new MapSqlParameterSource().addValue("u", userId).addValue("unit", unitId),
                (rs, n) -> new Count(rs.getObject("id", UUID.class), rs.getInt("completed"), rs.getInt("total")));
    }

    /** The lesson's pages this user has completed, in page order. */
    public List<UUID> completedPageIds(UUID userId, UUID lessonId) {
        return jdbc.query(
                "SELECT p.id FROM lesson_pages p "
                        + "JOIN lesson_page_completions c ON c.lesson_page_id = p.id AND c.user_id = :u "
                        + "WHERE p.lesson_id = :l AND p.published_at IS NOT NULL ORDER BY p.display_order",
                new MapSqlParameterSource().addValue("u", userId).addValue("l", lessonId),
                (rs, n) -> rs.getObject("id", UUID.class));
    }

    /**
     * Spec 096: records every listed page that exists and is published as completed by the user;
     * pages already completed keep their first moment, other ids are simply not matched.
     * Returns how many completions were newly created.
     */
    public int markCompletedBulk(UUID userId, Collection<UUID> pageIds) {
        if (pageIds.isEmpty()) return 0;
        return jdbc.update("INSERT INTO lesson_page_completions (user_id, lesson_page_id) "
                        + "SELECT :u, p.id FROM lesson_pages p "
                        + "WHERE p.id IN (:ids) AND p.published_at IS NOT NULL "
                        + "ON CONFLICT (user_id, lesson_page_id) DO NOTHING",
                new MapSqlParameterSource().addValue("u", userId).addValue("ids", pageIds));
    }

    /**
     * Spec 096: the course's published pages in reading order with their lesson and unit, for
     * everyone — the same rows as {@link #courseOutline} without completions.
     */
    public List<PublishedOutlineRow> publishedOutline(String courseId) {
        return jdbc.query(
                "SELECT un.id AS unit_id, un.title AS unit_title, l.id AS lesson_id, l.title AS lesson_title, "
                        + "l.kind AS lesson_kind, p.id AS page_id, p.published_title AS page_title "
                        + "FROM units un "
                        + "JOIN lessons l ON l.unit_id = un.id "
                        + "JOIN lesson_pages p ON p.lesson_id = l.id AND p.published_at IS NOT NULL "
                        + "WHERE un.course_id = :course "
                        + "ORDER BY un.display_order, l.display_order, p.display_order",
                new MapSqlParameterSource().addValue("course", courseId),
                (rs, n) -> new PublishedOutlineRow(rs.getObject("unit_id", UUID.class), rs.getString("unit_title"),
                        rs.getObject("lesson_id", UUID.class), rs.getString("lesson_title"),
                        rs.getString("lesson_kind"), rs.getObject("page_id", UUID.class),
                        rs.getString("page_title")));
    }

    /**
     * Every published page of the course in reading order (unit, lesson, page), with its lesson and
     * unit and whether this user completed it. Units and lessons without published pages yield no row.
     */
    public List<OutlineRow> courseOutline(UUID userId, String courseId) {
        return jdbc.query(
                "SELECT un.id AS unit_id, un.title AS unit_title, l.id AS lesson_id, l.title AS lesson_title, "
                        + "l.kind AS lesson_kind, p.id AS page_id, p.published_title AS page_title, "
                        + "(c.lesson_page_id IS NOT NULL) AS completed "
                        + "FROM units un "
                        + "JOIN lessons l ON l.unit_id = un.id "
                        + "JOIN lesson_pages p ON p.lesson_id = l.id AND p.published_at IS NOT NULL "
                        + "LEFT JOIN lesson_page_completions c ON c.lesson_page_id = p.id AND c.user_id = :u "
                        + "WHERE un.course_id = :course "
                        + "ORDER BY un.display_order, l.display_order, p.display_order",
                new MapSqlParameterSource().addValue("u", userId).addValue("course", courseId),
                (rs, n) -> new OutlineRow(rs.getObject("unit_id", UUID.class), rs.getString("unit_title"),
                        rs.getObject("lesson_id", UUID.class), rs.getString("lesson_title"),
                        rs.getString("lesson_kind"), rs.getObject("page_id", UUID.class),
                        rs.getString("page_title"), rs.getBoolean("completed")));
    }
}

package com.kuky.backend.lessons.repository;

import com.kuky.backend.lessons.model.LessonAudio;
import com.kuky.backend.lessons.model.LessonAudioFile;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/**
 * The shared audio library (spec 081). Never selects {@code data} except in {@link #findFile}: list and
 * usage queries stay light. A clip is in use while a block of a page's draft or published version
 * references it (each block id counted once), in its {@code audio_id} column or, for a CHAT or SCENE (specs 098, 099), in one
 * of the messages of its {@code content}. They have no foreign key, hence {@link #lockForUse} and
 * {@link #lockForDelete}.
 */
@Repository
public class LessonAudioRepository {

    private static final String META_COLUMNS = "a.id, a.name, a.file_name, a.content_type, a.byte_size, "
            + "a.duration_ms, a.version, a.created_at, a.updated_at, "
            + "(SELECT count(*) FROM (SELECT b.id FROM lesson_page_blocks b WHERE " + uses("b", "a.id")
            + " UNION SELECT pb.id FROM lesson_page_published_blocks pb WHERE " + uses("pb", "a.id")
            + ") u) AS usage_count";

    /** SQL: whether the block uses the clip {@code id} (a uuid expression). */
    private static String uses(String block, String id) {
        return "(" + block + ".audio_id = " + id + " OR (" + block + ".type IN ('CHAT', 'SCENE') AND " + block
                + ".content @> jsonb_build_object('messages', jsonb_build_array("
                + "jsonb_build_object('audioId', CAST(" + id + " AS text))))))";
    }

    private static final RowMapper<LessonAudio> MAPPER = (rs, n) -> new LessonAudio(
            rs.getObject("id", UUID.class),
            rs.getString("name"),
            rs.getString("file_name"),
            rs.getString("content_type"),
            rs.getInt("byte_size"),
            (Integer) rs.getObject("duration_ms"),
            rs.getInt("version"),
            rs.getInt("usage_count"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    private final NamedParameterJdbcTemplate jdbc;

    public LessonAudioRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public LessonAudio insert(String name, String fileName, String contentType, int byteSize,
                              Integer durationMs, byte[] data) {
        UUID id = jdbc.queryForObject(
                "INSERT INTO lesson_audio (name, file_name, content_type, byte_size, duration_ms, data) "
                        + "VALUES (:name, :n, :t, :s, :dur, :d) RETURNING id",
                new MapSqlParameterSource().addValue("name", name).addValue("n", fileName)
                        .addValue("t", contentType).addValue("s", byteSize)
                        .addValue("dur", durationMs).addValue("d", data),
                UUID.class);
        return findById(id).orElseThrow();
    }

    public Optional<LessonAudio> findById(UUID id) {
        return jdbc.query("SELECT " + META_COLUMNS + " FROM lesson_audio a WHERE a.id = :id",
                Map.of("id", id), MAPPER).stream().findFirst();
    }

    public Optional<LessonAudioFile> findFile(UUID id) {
        return jdbc.query("SELECT content_type, version, data FROM lesson_audio WHERE id = :id",
                Map.of("id", id),
                (rs, n) -> new LessonAudioFile(rs.getString("content_type"), rs.getInt("version"),
                        rs.getBytes("data"))).stream().findFirst();
    }

    /** Just the version, to answer a conditional request without loading the bytes. */
    public Optional<Integer> findVersion(UUID id) {
        return jdbc.query("SELECT version FROM lesson_audio WHERE id = :id", Map.of("id", id),
                (rs, n) -> rs.getInt("version")).stream().findFirst();
    }

    public List<LessonAudio> findPage(int limit, int offset) {
        return jdbc.query("SELECT " + META_COLUMNS + " FROM lesson_audio a "
                        + "ORDER BY a.created_at DESC, a.id LIMIT :l OFFSET :o",
                new MapSqlParameterSource().addValue("l", limit).addValue("o", offset), MAPPER);
    }

    public long count() {
        Long n = jdbc.queryForObject("SELECT count(*) FROM lesson_audio", Map.of(), Long.class);
        return n == null ? 0 : n;
    }

    /** Replaces the recording in place and bumps the version; empty when the clip does not exist. */
    public Optional<LessonAudio> replaceFile(UUID id, String fileName, String contentType, int byteSize,
                                             Integer durationMs, byte[] data) {
        int rows = jdbc.update("UPDATE lesson_audio SET file_name = :n, content_type = :t, byte_size = :s, "
                        + "duration_ms = :dur, data = :d, version = version + 1, updated_at = now() "
                        + "WHERE id = :id",
                new MapSqlParameterSource().addValue("n", fileName).addValue("t", contentType)
                        .addValue("s", byteSize).addValue("dur", durationMs).addValue("d", data)
                        .addValue("id", id));
        return rows == 0 ? Optional.empty() : findById(id);
    }

    /** Renames the clip (the version is unchanged: the recording is the same); empty when missing. */
    public Optional<LessonAudio> rename(UUID id, String name) {
        int rows = jdbc.update("UPDATE lesson_audio SET name = :name, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource().addValue("name", name).addValue("id", id));
        return rows == 0 ? Optional.empty() : findById(id);
    }

    /**
     * Holds the clip until the transaction ends so it cannot be deleted while a chat starts using it; false when
     * it does not exist.
     */
    public boolean lockForUse(UUID id) {
        return !jdbc.queryForList("SELECT id FROM lesson_audio WHERE id = :id FOR KEY SHARE", Map.of("id", id),
                UUID.class).isEmpty();
    }

    /** Waits for whoever is attaching the clip ({@link #lockForUse}); uses must be looked up after this. */
    public void lockForDelete(UUID id) {
        jdbc.queryForList("SELECT id FROM lesson_audio WHERE id = :id FOR UPDATE", Map.of("id", id), UUID.class);
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM lesson_audio WHERE id = :id", Map.of("id", id));
    }

    /**
     * Up to {@code limit} places that use the clip, as "lesson › page" — in a page's draft, its published
     * version or both, each page once.
     */
    public List<String> findUsages(UUID id, int limit) {
        return jdbc.query("SELECT l.title AS lesson_title, p.title AS page_title "
                        + "FROM lesson_pages p "
                        + "JOIN lessons l ON l.id = p.lesson_id "
                        + "WHERE p.id IN (SELECT b.lesson_page_id FROM lesson_page_blocks b WHERE " + uses("b", "CAST(:id AS uuid)")
                        + " UNION SELECT pb.lesson_page_id FROM lesson_page_published_blocks pb "
                        + "WHERE " + uses("pb", "CAST(:id AS uuid)") + ") "
                        + "ORDER BY l.title, p.display_order LIMIT :lim",
                new MapSqlParameterSource().addValue("id", id).addValue("lim", limit),
                (rs, n) -> rs.getString("lesson_title") + " › " + rs.getString("page_title"));
    }
}

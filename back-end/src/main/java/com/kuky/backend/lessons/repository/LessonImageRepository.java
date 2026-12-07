package com.kuky.backend.lessons.repository;

import com.kuky.backend.lessons.model.LessonImage;
import com.kuky.backend.lessons.model.LessonImageFile;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** Never selects {@code data} except in {@link #findFile}: list and usage queries stay light. */
@Repository
public class LessonImageRepository {

    private static final String META_COLUMNS = "i.id, i.file_name, i.content_type, i.byte_size, "
            + "i.version, i.created_at, i.updated_at, "
            // Spec 079: a block in the draft, the published version or both counts once.
            // Spec 080: a flip card using it on its front or back counts too.
            + "(SELECT count(*) FROM (SELECT b.id FROM lesson_page_blocks b WHERE b.image_id = i.id "
            + "OR b.front_image_id = i.id OR b.back_image_id = i.id "
            + "UNION SELECT pb.id FROM lesson_page_published_blocks pb WHERE pb.image_id = i.id "
            + "OR pb.front_image_id = i.id OR pb.back_image_id = i.id) u) AS usage_count";

    private static final RowMapper<LessonImage> MAPPER = (rs, n) -> new LessonImage(
            rs.getObject("id", UUID.class),
            rs.getString("file_name"),
            rs.getString("content_type"),
            rs.getInt("byte_size"),
            rs.getInt("version"),
            rs.getInt("usage_count"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    private final NamedParameterJdbcTemplate jdbc;

    public LessonImageRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public LessonImage insert(String fileName, String contentType, int byteSize, byte[] data) {
        UUID id = jdbc.queryForObject(
                "INSERT INTO lesson_images (file_name, content_type, byte_size, data) "
                        + "VALUES (:n, :t, :s, :d) RETURNING id",
                new MapSqlParameterSource().addValue("n", fileName).addValue("t", contentType)
                        .addValue("s", byteSize).addValue("d", data),
                UUID.class);
        return findById(id).orElseThrow();
    }

    public Optional<LessonImage> findById(UUID id) {
        return jdbc.query("SELECT " + META_COLUMNS + " FROM lesson_images i WHERE i.id = :id",
                Map.of("id", id), MAPPER).stream().findFirst();
    }

    public Optional<LessonImageFile> findFile(UUID id) {
        return jdbc.query("SELECT content_type, version, data FROM lesson_images WHERE id = :id",
                Map.of("id", id),
                (rs, n) -> new LessonImageFile(rs.getString("content_type"), rs.getInt("version"),
                        rs.getBytes("data"))).stream().findFirst();
    }

    public List<LessonImage> findPage(int limit, int offset) {
        return jdbc.query("SELECT " + META_COLUMNS + " FROM lesson_images i "
                        + "ORDER BY i.created_at DESC, i.id LIMIT :l OFFSET :o",
                new MapSqlParameterSource().addValue("l", limit).addValue("o", offset), MAPPER);
    }

    public long count() {
        Long n = jdbc.queryForObject("SELECT count(*) FROM lesson_images", Map.of(), Long.class);
        return n == null ? 0 : n;
    }

    /** Replaces the file in place and bumps the version; empty when the image does not exist. */
    public Optional<LessonImage> replaceFile(UUID id, String fileName, String contentType,
                                             int byteSize, byte[] data) {
        int rows = jdbc.update("UPDATE lesson_images SET file_name = :n, content_type = :t, "
                        + "byte_size = :s, data = :d, version = version + 1, updated_at = now() "
                        + "WHERE id = :id",
                new MapSqlParameterSource().addValue("n", fileName).addValue("t", contentType)
                        .addValue("s", byteSize).addValue("d", data).addValue("id", id));
        return rows == 0 ? Optional.empty() : findById(id);
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM lesson_images WHERE id = :id", Map.of("id", id));
    }


    /**
     * Up to {@code limit} places that use the image, as "lesson › page" — in a page's draft, its
     * published version or both (spec 079), each page once. A flip card's front or back picture
     * counts too (spec 080).
     */
    public List<String> findUsages(UUID id, int limit) {
        return jdbc.query("SELECT l.title AS lesson_title, p.title AS page_title "
                        + "FROM lesson_pages p "
                        + "JOIN lessons l ON l.id = p.lesson_id "
                        + "WHERE p.id IN (SELECT b.lesson_page_id FROM lesson_page_blocks b "
                        + "WHERE b.image_id = :id OR b.front_image_id = :id OR b.back_image_id = :id "
                        + "UNION SELECT pb.lesson_page_id FROM lesson_page_published_blocks pb "
                        + "WHERE pb.image_id = :id OR pb.front_image_id = :id OR pb.back_image_id = :id) "
                        + "ORDER BY l.title, p.display_order LIMIT :lim",
                new MapSqlParameterSource().addValue("id", id).addValue("lim", limit),
                (rs, n) -> rs.getString("lesson_title") + " › " + rs.getString("page_title"));
    }
}

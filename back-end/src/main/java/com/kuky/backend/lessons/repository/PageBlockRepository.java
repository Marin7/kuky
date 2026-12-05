package com.kuky.backend.lessons.repository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.lessons.model.PageBlock;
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
public class PageBlockRepository {

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final NamedParameterJdbcTemplate jdbc;

    public PageBlockRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final String SELECT_BLOCK = "SELECT b.*, i.version AS image_version "
            + "FROM lesson_page_blocks b LEFT JOIN lesson_images i ON i.id = b.image_id ";

    private static final RowMapper<PageBlock> BLOCK_MAPPER = (rs, n) -> new PageBlock(
            rs.getObject("id", UUID.class),
            rs.getObject("lesson_page_id", UUID.class),
            rs.getString("type"),
            readJson(rs.getString("content")),
            rs.getInt("display_order"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant(),
            rs.getObject("image_id", UUID.class),
            (Integer) rs.getObject("image_version"),
            rs.getInt("row_index"),
            rs.getObject("parent_block_id", UUID.class));

    /** Every block of the page: top-level ones first (in order), then children by group and position. */
    public List<PageBlock> findByPage(UUID pageId) {
        return jdbc.query(SELECT_BLOCK + "WHERE b.lesson_page_id = :p "
                + "ORDER BY b.parent_block_id NULLS FIRST, b.display_order", Map.of("p", pageId), BLOCK_MAPPER);
    }

    public List<PageBlock> findTopLevel(UUID pageId) {
        return jdbc.query(SELECT_BLOCK + "WHERE b.lesson_page_id = :p AND b.parent_block_id IS NULL "
                + "ORDER BY b.display_order", Map.of("p", pageId), BLOCK_MAPPER);
    }

    public List<PageBlock> findChildren(UUID groupId) {
        return jdbc.query(SELECT_BLOCK + "WHERE b.parent_block_id = :g ORDER BY b.display_order",
                Map.of("g", groupId), BLOCK_MAPPER);
    }

    /** Every block of every page of a lesson, ordered by page then block position. */
    public List<PageBlock> findByLesson(UUID lessonId) {
        return jdbc.query("SELECT b.*, i.version AS image_version FROM lesson_page_blocks b "
                + "LEFT JOIN lesson_images i ON i.id = b.image_id "
                + "JOIN lesson_pages p ON p.id = b.lesson_page_id "
                + "WHERE p.lesson_id = :l "
                + "ORDER BY p.display_order, b.parent_block_id NULLS FIRST, b.display_order",
                Map.of("l", lessonId), BLOCK_MAPPER);
    }

    public Optional<PageBlock> findById(UUID id) {
        return jdbc.query(SELECT_BLOCK + "WHERE b.id = :id", Map.of("id", id),
                BLOCK_MAPPER).stream().findFirst();
    }

    public int countTopLevel(UUID pageId) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = :p AND parent_block_id IS NULL",
                Map.of("p", pageId), Integer.class);
        return n == null ? 0 : n;
    }

    public int countChildren(UUID groupId) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE parent_block_id = :g",
                Map.of("g", groupId), Integer.class);
        return n == null ? 0 : n;
    }

    /** Every block of the page, children and groups included (the 100-block limit counts all). */
    public int countByPage(UUID pageId) {
        Integer n = jdbc.queryForObject(
                "SELECT count(*) FROM lesson_page_blocks WHERE lesson_page_id = :p",
                Map.of("p", pageId), Integer.class);
        return n == null ? 0 : n;
    }

    /**
     * Inserts a block. Without {@code parentId} it becomes its own last top-level row; with one it is
     * a child of that group at {@code displayOrder}, alone in a new last row of the group.
     */
    public PageBlock insert(UUID pageId, String type, JsonNode content, int displayOrder,
                            UUID imageId, UUID parentId) {
        String rowExpr = parentId == null
                ? "(SELECT COALESCE(MAX(row_index) + 1, 0) FROM lesson_page_blocks "
                        + "WHERE lesson_page_id = :p AND parent_block_id IS NULL)"
                : "(SELECT COALESCE(MAX(row_index) + 1, 0) FROM lesson_page_blocks "
                        + "WHERE parent_block_id = :parent)";
        UUID id = jdbc.queryForObject(
                "INSERT INTO lesson_page_blocks (lesson_page_id, type, content, display_order, image_id, "
                        + "parent_block_id, row_index) VALUES (:p, :t, CAST(:c AS jsonb), :o, :img, :parent, "
                        + rowExpr + ") RETURNING id",
                new MapSqlParameterSource()
                        .addValue("p", pageId)
                        .addValue("t", type)
                        .addValue("c", writeJson(content))
                        .addValue("o", displayOrder)
                        .addValue("img", imageId)
                        .addValue("parent", parentId),
                UUID.class);
        return findById(id).orElseThrow();
    }

    /** Sets where the block lives: its group (null = top level), position and (top-level) row. */
    public void setPlacement(UUID id, UUID parentId, int displayOrder, int rowIndex) {
        jdbc.update("UPDATE lesson_page_blocks SET parent_block_id = :parent, display_order = :o, "
                        + "row_index = :r WHERE id = :id",
                new MapSqlParameterSource().addValue("parent", parentId).addValue("o", displayOrder)
                        .addValue("r", rowIndex).addValue("id", id));
    }

    public void setImage(UUID id, UUID imageId) {
        jdbc.update("UPDATE lesson_page_blocks SET image_id = :img, updated_at = now() WHERE id = :id",
                new MapSqlParameterSource().addValue("img", imageId).addValue("id", id));
    }

    public void updateContent(UUID id, JsonNode content) {
        jdbc.update("UPDATE lesson_page_blocks SET content = CAST(:c AS jsonb), "
                        + "updated_at = now() WHERE id = :id",
                new MapSqlParameterSource().addValue("c", writeJson(content)).addValue("id", id));
    }

    /** Sets the block's reading-order position and its (0-based) row. */
    public void setPosition(UUID id, int displayOrder, int rowIndex) {
        jdbc.update("UPDATE lesson_page_blocks SET display_order = :o, row_index = :r WHERE id = :id",
                new MapSqlParameterSource().addValue("o", displayOrder).addValue("r", rowIndex)
                        .addValue("id", id));
    }

    public void deleteById(UUID id) {
        jdbc.update("DELETE FROM lesson_page_blocks WHERE id = :id", Map.of("id", id));
    }

    private static JsonNode readJson(String json) {
        try {
            return MAPPER.readTree(json);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored block content is not valid JSON", e);
        }
    }

    private static String writeJson(JsonNode node) {
        try {
            return MAPPER.writeValueAsString(node);
        } catch (JsonProcessingException e) {
            throw new IllegalArgumentException("El contenido del bloque no es válido.");
        }
    }
}

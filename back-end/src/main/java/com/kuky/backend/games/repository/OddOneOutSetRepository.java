package com.kuky.backend.games.repository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.games.model.OddOneOutGroup;
import com.kuky.backend.games.model.OddOneOutItem;
import com.kuky.backend.games.model.OddOneOutSet;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** The sets of the game "El intruso" (spec 095); the groups live in one JSONB column. */
@Repository
public class OddOneOutSetRepository {

    /** The stored JSON shapes. */
    record ItemJson(String id, String text) {
    }

    record GroupJson(String id, List<ItemJson> items, String intruderId, String explanation) {
    }

    private static final TypeReference<List<GroupJson>> GROUPS = new TypeReference<>() {
    };

    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper json;
    private final RowMapper<OddOneOutSet> mapper;

    public OddOneOutSetRepository(NamedParameterJdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.mapper = (rs, n) -> new OddOneOutSet(
                rs.getObject("id", UUID.class),
                rs.getString("topic"),
                readGroups(rs.getString("groups")),
                rs.getInt("display_order"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant(),
                rs.getObject("updated_at", OffsetDateTime.class).toInstant());
    }

    private List<OddOneOutGroup> readGroups(String raw) {
        try {
            return json.readValue(raw, GROUPS).stream()
                    .map(g -> new OddOneOutGroup(UUID.fromString(g.id()),
                            g.items().stream()
                                    .map(i -> new OddOneOutItem(UUID.fromString(i.id()), i.text()))
                                    .toList(),
                            UUID.fromString(g.intruderId()),
                            g.explanation() == null ? "" : g.explanation()))
                    .toList();
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored odd-one-out groups are not valid JSON", e);
        }
    }

    private String writeGroups(List<OddOneOutGroup> groups) {
        try {
            return json.writeValueAsString(groups.stream()
                    .map(g -> new GroupJson(g.id().toString(),
                            g.items().stream().map(i -> new ItemJson(i.id().toString(), i.text())).toList(),
                            g.intruderId().toString(), g.explanation()))
                    .toList());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not write odd-one-out groups", e);
        }
    }

    /** Serialises every change to the order (create, move, delete) for the transaction. */
    public void lockOrder() {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended('odd-one-out-order', 0))",
                new MapSqlParameterSource(), (rs, n) -> 1);
    }

    public List<OddOneOutSet> findAllOrdered() {
        return jdbc.query("SELECT * FROM odd_one_out_sets ORDER BY display_order", mapper);
    }

    public Optional<OddOneOutSet> findById(UUID id) {
        return jdbc.query("SELECT * FROM odd_one_out_sets WHERE id = :id",
                new MapSqlParameterSource("id", id), mapper).stream().findFirst();
    }

    public int count() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM odd_one_out_sets",
                new MapSqlParameterSource(), Integer.class);
        return n == null ? 0 : n;
    }

    public OddOneOutSet insert(String topic, List<OddOneOutGroup> groups, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO odd_one_out_sets (topic, groups, display_order) "
                        + "VALUES (:t, CAST(:g AS jsonb), :o) RETURNING *",
                new MapSqlParameterSource("t", topic)
                        .addValue("g", writeGroups(groups)).addValue("o", displayOrder),
                mapper);
    }

    public OddOneOutSet update(UUID id, String topic, List<OddOneOutGroup> groups) {
        return jdbc.queryForObject(
                "UPDATE odd_one_out_sets SET topic = :t, groups = CAST(:g AS jsonb), updated_at = now() "
                        + "WHERE id = :id RETURNING *",
                new MapSqlParameterSource("id", id).addValue("t", topic).addValue("g", writeGroups(groups)),
                mapper);
    }

    /** Adds {@code delta} to the order of the sets whose order is in {@code [from, to]}. */
    public void shiftRange(int from, int to, int delta) {
        jdbc.update("UPDATE odd_one_out_sets SET display_order = display_order + :delta "
                        + "WHERE display_order BETWEEN :from AND :to",
                new MapSqlParameterSource("delta", delta).addValue("from", from).addValue("to", to));
    }

    public void setOrder(UUID id, int order) {
        jdbc.update("UPDATE odd_one_out_sets SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource("id", id).addValue("o", order));
    }

    public void delete(UUID id) {
        jdbc.update("DELETE FROM odd_one_out_sets WHERE id = :id", new MapSqlParameterSource("id", id));
    }

    /** Closes the gap left at {@code order}. */
    public void compactAfter(int order) {
        jdbc.update("UPDATE odd_one_out_sets SET display_order = display_order - 1 WHERE display_order > :o",
                new MapSqlParameterSource("o", order));
    }
}

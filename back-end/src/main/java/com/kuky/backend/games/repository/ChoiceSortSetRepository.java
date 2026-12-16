package com.kuky.backend.games.repository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.games.model.ChoiceSortItem;
import com.kuky.backend.games.model.ChoiceSortSet;
import com.kuky.backend.games.model.SortKind;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * The sets of the two-box sorting game (specs 093, 094); items live in one JSONB column. Positions
 * are per kind, so every query is scoped to one {@link SortKind}.
 */
@Repository
public class ChoiceSortSetRepository {

    /** The stored JSON shape of one item. */
    record ItemJson(String id, String text, String choice, String hint, String note, String serForm, String estarForm) {
    }

    private static final TypeReference<List<ItemJson>> ITEMS = new TypeReference<>() {
    };

    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper json;
    private final RowMapper<ChoiceSortSet> mapper;

    public ChoiceSortSetRepository(NamedParameterJdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.mapper = (rs, n) -> new ChoiceSortSet(
                rs.getObject("id", UUID.class),
                SortKind.valueOf(rs.getString("kind")),
                rs.getString("topic"),
                readItems(rs.getString("items")),
                rs.getInt("display_order"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant(),
                rs.getObject("updated_at", OffsetDateTime.class).toInstant());
    }

    private List<ChoiceSortItem> readItems(String raw) {
        try {
            return json.readValue(raw, ITEMS).stream()
                    .map(i -> new ChoiceSortItem(UUID.fromString(i.id()), i.text(), i.choice(),
                            i.hint() == null ? "" : i.hint(), i.note() == null ? "" : i.note(),
                            i.serForm() == null ? "" : i.serForm(),
                            i.estarForm() == null ? "" : i.estarForm()))
                    .toList();
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored choice-sort items are not valid JSON", e);
        }
    }

    private String writeItems(List<ChoiceSortItem> items) {
        try {
            return json.writeValueAsString(items.stream()
                    .map(i -> new ItemJson(i.id().toString(), i.text(), i.choice(), i.hint(), i.note(), i.serForm(),
                            i.estarForm()))
                    .toList());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not write choice-sort items", e);
        }
    }

    private static MapSqlParameterSource params(SortKind kind) {
        return new MapSqlParameterSource("kind", kind.name());
    }

    /** Serialises every change to one kind's order (create, move, delete) for the transaction. */
    public void lockOrder(SortKind kind) {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended('choice-sort-order:' || :kind, 0))",
                params(kind), (rs, n) -> 1);
    }

    public List<ChoiceSortSet> findAllOrdered(SortKind kind) {
        return jdbc.query("SELECT * FROM choice_sort_sets WHERE kind = :kind ORDER BY display_order",
                params(kind), mapper);
    }

    public Optional<ChoiceSortSet> findById(SortKind kind, UUID id) {
        return jdbc.query("SELECT * FROM choice_sort_sets WHERE kind = :kind AND id = :id",
                params(kind).addValue("id", id), mapper).stream().findFirst();
    }

    public int count(SortKind kind) {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM choice_sort_sets WHERE kind = :kind",
                params(kind), Integer.class);
        return n == null ? 0 : n;
    }

    public ChoiceSortSet insert(SortKind kind, String topic, List<ChoiceSortItem> items, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO choice_sort_sets (kind, topic, items, display_order) "
                        + "VALUES (:kind, :t, CAST(:i AS jsonb), :o) RETURNING *",
                params(kind).addValue("t", topic).addValue("i", writeItems(items)).addValue("o", displayOrder),
                mapper);
    }

    public ChoiceSortSet update(SortKind kind, UUID id, String topic, List<ChoiceSortItem> items) {
        return jdbc.queryForObject(
                "UPDATE choice_sort_sets SET topic = :t, items = CAST(:i AS jsonb), updated_at = now() "
                        + "WHERE kind = :kind AND id = :id RETURNING *",
                params(kind).addValue("id", id).addValue("t", topic).addValue("i", writeItems(items)),
                mapper);
    }

    /** Adds {@code delta} to the order of the kind's sets whose order is in {@code [from, to]}. */
    public void shiftRange(SortKind kind, int from, int to, int delta) {
        jdbc.update("UPDATE choice_sort_sets SET display_order = display_order + :delta "
                        + "WHERE kind = :kind AND display_order BETWEEN :from AND :to",
                params(kind).addValue("delta", delta).addValue("from", from).addValue("to", to));
    }

    public void setOrder(SortKind kind, UUID id, int order) {
        jdbc.update("UPDATE choice_sort_sets SET display_order = :o WHERE kind = :kind AND id = :id",
                params(kind).addValue("id", id).addValue("o", order));
    }

    public void delete(SortKind kind, UUID id) {
        jdbc.update("DELETE FROM choice_sort_sets WHERE kind = :kind AND id = :id",
                params(kind).addValue("id", id));
    }

    /** Closes the gap left at {@code order}. */
    public void compactAfter(SortKind kind, int order) {
        jdbc.update("UPDATE choice_sort_sets SET display_order = display_order - 1 "
                + "WHERE kind = :kind AND display_order > :o", params(kind).addValue("o", order));
    }
}

package com.kuky.backend.games.repository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.games.model.Article;
import com.kuky.backend.games.model.GenderSortSet;
import com.kuky.backend.games.model.GenderSortWord;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** The word sets of "¿El o la?" (spec 093); words live in one JSONB column. */
@Repository
public class GenderSortSetRepository {

    /** The stored JSON shape of one word. */
    record WordJson(String id, String word, String article, String hint, String note) {
    }

    private static final TypeReference<List<WordJson>> WORDS = new TypeReference<>() {
    };

    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper json;
    private final RowMapper<GenderSortSet> mapper;

    public GenderSortSetRepository(NamedParameterJdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.mapper = (rs, n) -> new GenderSortSet(
                rs.getObject("id", UUID.class),
                rs.getString("topic"),
                readWords(rs.getString("words")),
                rs.getInt("display_order"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant(),
                rs.getObject("updated_at", OffsetDateTime.class).toInstant());
    }

    private List<GenderSortWord> readWords(String raw) {
        try {
            return json.readValue(raw, WORDS).stream()
                    .map(w -> new GenderSortWord(UUID.fromString(w.id()), w.word(), Article.valueOf(w.article()),
                            w.hint() == null ? "" : w.hint(), w.note() == null ? "" : w.note()))
                    .toList();
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored gender-sort words are not valid JSON", e);
        }
    }

    private String writeWords(List<GenderSortWord> words) {
        try {
            return json.writeValueAsString(words.stream()
                    .map(w -> new WordJson(w.id().toString(), w.word(), w.article().name(), w.hint(), w.note()))
                    .toList());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not write gender-sort words", e);
        }
    }

    /** Serialises every change to the sets' order (create, move, delete) for the transaction. */
    public void lockOrder() {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended('gender-sort-order', 0))",
                Map.of(), (rs, n) -> 1);
    }

    public List<GenderSortSet> findAllOrdered() {
        return jdbc.query("SELECT * FROM gender_sort_sets ORDER BY display_order", Map.of(), mapper);
    }

    public Optional<GenderSortSet> findById(UUID id) {
        return jdbc.query("SELECT * FROM gender_sort_sets WHERE id = :id", Map.of("id", id), mapper)
                .stream().findFirst();
    }

    public int count() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM gender_sort_sets", Map.of(), Integer.class);
        return n == null ? 0 : n;
    }

    public GenderSortSet insert(String topic, List<GenderSortWord> words, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO gender_sort_sets (topic, words, display_order) "
                        + "VALUES (:t, CAST(:w AS jsonb), :o) RETURNING *",
                new MapSqlParameterSource().addValue("t", topic).addValue("w", writeWords(words))
                        .addValue("o", displayOrder),
                mapper);
    }

    public GenderSortSet update(UUID id, String topic, List<GenderSortWord> words) {
        return jdbc.queryForObject(
                "UPDATE gender_sort_sets SET topic = :t, words = CAST(:w AS jsonb), updated_at = now() "
                        + "WHERE id = :id RETURNING *",
                new MapSqlParameterSource().addValue("id", id).addValue("t", topic)
                        .addValue("w", writeWords(words)),
                mapper);
    }

    /** Adds {@code delta} to the order of every set whose order is in {@code [from, to]}. */
    public void shiftRange(int from, int to, int delta) {
        jdbc.update("UPDATE gender_sort_sets SET display_order = display_order + :delta "
                        + "WHERE display_order BETWEEN :from AND :to",
                new MapSqlParameterSource().addValue("delta", delta).addValue("from", from).addValue("to", to));
    }

    public void setOrder(UUID id, int order) {
        jdbc.update("UPDATE gender_sort_sets SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource().addValue("id", id).addValue("o", order));
    }

    public void delete(UUID id) {
        jdbc.update("DELETE FROM gender_sort_sets WHERE id = :id", Map.of("id", id));
    }

    /** Closes the gap left at {@code order}. */
    public void compactAfter(int order) {
        jdbc.update("UPDATE gender_sort_sets SET display_order = display_order - 1 WHERE display_order > :o",
                Map.of("o", order));
    }
}

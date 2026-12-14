package com.kuky.backend.games.repository;

import com.kuky.backend.games.model.GuessWord;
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
public class GuessWordRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public GuessWordRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final RowMapper<GuessWord> MAPPER = (rs, n) -> new GuessWord(
            rs.getObject("id", UUID.class),
            rs.getString("word"),
            rs.getString("description"),
            rs.getInt("display_order"),
            rs.getObject("created_at", OffsetDateTime.class).toInstant(),
            rs.getObject("updated_at", OffsetDateTime.class).toInstant());

    /** Serialises every change to the words' order (create, move, delete) for the transaction. */
    public void lockOrder() {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended('guess-word-order', 0))",
                Map.of(), (rs, n) -> 1);
    }

    public List<GuessWord> findAllOrdered() {
        return jdbc.query("SELECT * FROM guess_word_words ORDER BY display_order", Map.of(), MAPPER);
    }

    public Optional<GuessWord> findById(UUID id) {
        return jdbc.query("SELECT * FROM guess_word_words WHERE id = :id", Map.of("id", id), MAPPER)
                .stream().findFirst();
    }

    public int count() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM guess_word_words", Map.of(), Integer.class);
        return n == null ? 0 : n;
    }

    public GuessWord insert(String word, String description, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO guess_word_words (word, description, display_order) "
                        + "VALUES (:w, :d, :o) RETURNING *",
                new MapSqlParameterSource().addValue("w", word).addValue("d", description)
                        .addValue("o", displayOrder),
                MAPPER);
    }

    public GuessWord update(UUID id, String word, String description) {
        return jdbc.queryForObject(
                "UPDATE guess_word_words SET word = :w, description = :d, updated_at = now() "
                        + "WHERE id = :id RETURNING *",
                new MapSqlParameterSource().addValue("id", id).addValue("w", word).addValue("d", description),
                MAPPER);
    }

    /** Adds {@code delta} to the order of every word whose order is in {@code [from, to]}. */
    public void shiftRange(int from, int to, int delta) {
        jdbc.update("UPDATE guess_word_words SET display_order = display_order + :delta "
                        + "WHERE display_order BETWEEN :from AND :to",
                new MapSqlParameterSource().addValue("delta", delta).addValue("from", from).addValue("to", to));
    }

    public void setOrder(UUID id, int order) {
        jdbc.update("UPDATE guess_word_words SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource().addValue("id", id).addValue("o", order));
    }

    public void delete(UUID id) {
        jdbc.update("DELETE FROM guess_word_words WHERE id = :id", Map.of("id", id));
    }

    /** Closes the gap left at {@code order}. */
    public void compactAfter(int order) {
        jdbc.update("UPDATE guess_word_words SET display_order = display_order - 1 WHERE display_order > :o",
                Map.of("o", order));
    }
}

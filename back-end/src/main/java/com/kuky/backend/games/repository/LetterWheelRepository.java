package com.kuky.backend.games.repository;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.kuky.backend.games.model.LetterWheel;
import com.kuky.backend.games.model.WheelLetter;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.time.OffsetDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

/** The wheels of "La rueda de letras" (spec 092); letters live in one JSONB column. */
@Repository
public class LetterWheelRepository {

    /** The stored JSON shape of one letter. */
    record LetterJson(String letter, String mode, String word, String clue, List<String> alternatives) {
    }

    private static final TypeReference<List<LetterJson>> LETTERS = new TypeReference<>() {
    };

    private final NamedParameterJdbcTemplate jdbc;
    private final ObjectMapper json;
    private final RowMapper<LetterWheel> mapper;

    public LetterWheelRepository(NamedParameterJdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
        this.mapper = (rs, n) -> new LetterWheel(
                rs.getObject("id", UUID.class),
                rs.getString("topic"),
                readLetters(rs.getString("letters")),
                rs.getInt("display_order"),
                rs.getObject("created_at", OffsetDateTime.class).toInstant(),
                rs.getObject("updated_at", OffsetDateTime.class).toInstant());
    }

    private List<WheelLetter> readLetters(String raw) {
        try {
            return json.readValue(raw, LETTERS).stream()
                    .map(l -> new WheelLetter(l.letter().charAt(0), WheelLetter.Mode.valueOf(l.mode()),
                            l.word(), l.clue(), l.alternatives()))
                    .toList();
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored wheel letters are not valid JSON", e);
        }
    }

    private String writeLetters(List<WheelLetter> letters) {
        try {
            return json.writeValueAsString(letters.stream()
                    .map(l -> new LetterJson(String.valueOf(l.letter()), l.mode().name(), l.word(), l.clue(),
                            l.alternatives()))
                    .toList());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Could not write wheel letters", e);
        }
    }

    /** Serialises every change to the wheels' order (create, move, delete) for the transaction. */
    public void lockOrder() {
        jdbc.query("SELECT pg_advisory_xact_lock(hashtextextended('letter-wheel-order', 0))",
                Map.of(), (rs, n) -> 1);
    }

    public List<LetterWheel> findAllOrdered() {
        return jdbc.query("SELECT * FROM letter_wheels ORDER BY display_order", Map.of(), mapper);
    }

    public Optional<LetterWheel> findById(UUID id) {
        return jdbc.query("SELECT * FROM letter_wheels WHERE id = :id", Map.of("id", id), mapper)
                .stream().findFirst();
    }

    public int count() {
        Integer n = jdbc.queryForObject("SELECT count(*) FROM letter_wheels", Map.of(), Integer.class);
        return n == null ? 0 : n;
    }

    public LetterWheel insert(String topic, List<WheelLetter> letters, int displayOrder) {
        return jdbc.queryForObject(
                "INSERT INTO letter_wheels (topic, letters, display_order) "
                        + "VALUES (:t, CAST(:l AS jsonb), :o) RETURNING *",
                new MapSqlParameterSource().addValue("t", topic).addValue("l", writeLetters(letters))
                        .addValue("o", displayOrder),
                mapper);
    }

    public LetterWheel update(UUID id, String topic, List<WheelLetter> letters) {
        return jdbc.queryForObject(
                "UPDATE letter_wheels SET topic = :t, letters = CAST(:l AS jsonb), updated_at = now() "
                        + "WHERE id = :id RETURNING *",
                new MapSqlParameterSource().addValue("id", id).addValue("t", topic)
                        .addValue("l", writeLetters(letters)),
                mapper);
    }

    /** Adds {@code delta} to the order of every wheel whose order is in {@code [from, to]}. */
    public void shiftRange(int from, int to, int delta) {
        jdbc.update("UPDATE letter_wheels SET display_order = display_order + :delta "
                        + "WHERE display_order BETWEEN :from AND :to",
                new MapSqlParameterSource().addValue("delta", delta).addValue("from", from).addValue("to", to));
    }

    public void setOrder(UUID id, int order) {
        jdbc.update("UPDATE letter_wheels SET display_order = :o WHERE id = :id",
                new MapSqlParameterSource().addValue("id", id).addValue("o", order));
    }

    public void delete(UUID id) {
        jdbc.update("DELETE FROM letter_wheels WHERE id = :id", Map.of("id", id));
    }

    /** Closes the gap left at {@code order}. */
    public void compactAfter(int order) {
        jdbc.update("UPDATE letter_wheels SET display_order = display_order - 1 WHERE display_order > :o",
                Map.of("o", order));
    }
}

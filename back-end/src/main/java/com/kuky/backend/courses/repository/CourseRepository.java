package com.kuky.backend.courses.repository;

import com.kuky.backend.courses.model.Course;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Map;
import java.util.Optional;

@Repository
public class CourseRepository {

    private final NamedParameterJdbcTemplate jdbc;

    public CourseRepository(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    private static final RowMapper<Course> MAPPER = (rs, n) ->
            new Course(rs.getString("id"), rs.getString("name"), rs.getInt("display_order"));

    public List<Course> findAllOrdered() {
        return jdbc.query("SELECT * FROM courses ORDER BY display_order", Map.of(), MAPPER);
    }

    public Optional<Course> findById(String id) {
        return jdbc.query("SELECT * FROM courses WHERE id = :id", Map.of("id", id), MAPPER)
                .stream().findFirst();
    }
}

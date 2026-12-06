package com.kuky.backend.lessons;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Spec 079: visitors only see published pages. Tests that build content through the teacher endpoints
 * and then read it the way a visitor does (public lesson, check/reveal, progress) publish first, through
 * the real publish endpoint.
 */
public final class PagePublishing {

    private PagePublishing() {
    }

    /** Publishes every page that was never published or has unpublished changes. */
    public static void publishAll(MockMvc mvc, RequestPostProcessor admin, JdbcTemplate jdbc) throws Exception {
        for (UUID id : jdbc.queryForList(
                "SELECT id FROM lesson_pages WHERE published_at IS NULL OR has_unpublished_changes", UUID.class)) {
            mvc.perform(post("/api/v1/admin/lesson-pages/" + id + "/publish").with(admin))
                    .andExpect(status().isOk());
        }
    }
}

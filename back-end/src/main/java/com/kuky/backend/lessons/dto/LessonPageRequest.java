package com.kuky.backend.lessons.dto;

import com.fasterxml.jackson.databind.JsonNode;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/**
 * The description is optional: absent/null is stored as an empty string. {@code translations} (spec 082)
 * is the optional Romanian/English title/description, used by the update only; absent/null clears it.
 * Page creation ignores it: a new page always starts untranslated.
 */
public record LessonPageRequest(
        @NotBlank @Size(max = 100) String title,
        @Size(max = 300) String description,
        JsonNode translations
) {

    /** A request without translations. */
    public LessonPageRequest(String title, String description) {
        this(title, description, null);
    }
}

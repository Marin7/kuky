package com.kuky.backend.lessons.model;

/** REGULAR lessons have pages and may hold activities; THEORY lessons are one page of reading. */
public enum LessonKind {
    REGULAR, THEORY;

    /** Null/blank means REGULAR; anything else must name a kind (else 422 via IllegalArgumentException). */
    public static LessonKind parse(String value) {
        if (value == null || value.isBlank()) {
            return REGULAR;
        }
        try {
            return valueOf(value.trim().toUpperCase(java.util.Locale.ROOT));
        } catch (IllegalArgumentException e) {
            throw new IllegalArgumentException("El tipo de lección debe ser REGULAR o THEORY.");
        }
    }
}

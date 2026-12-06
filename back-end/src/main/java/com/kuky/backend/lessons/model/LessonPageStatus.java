package com.kuky.backend.lessons.model;

/**
 * A lesson page's publication state (spec 079), derived from its two versions: never published
 * ({@code DRAFT}, invisible to visitors), published with nothing saved since the last publish or
 * discard ({@code PUBLISHED}), or published with saved draft changes ({@code CHANGED}).
 */
public enum LessonPageStatus {
    DRAFT,
    PUBLISHED,
    CHANGED
}

package com.kuky.backend.lessons.exception;

/** Discarding draft changes of a page that has never been published (spec 079): there is nothing to return to. */
public class LessonPageNotPublishedException extends RuntimeException {
    public LessonPageNotPublishedException() {
        super("Esta página aún no se ha publicado.");
    }
}

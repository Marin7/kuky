package com.kuky.backend.lessons.repository;

/**
 * Which version of a page's blocks to read (spec 079): the teacher's draft or the published copy
 * visitors see. The table name only ever comes from this enum, never from input.
 */
public enum BlockSet {
    DRAFT("lesson_page_blocks"),
    PUBLISHED("lesson_page_published_blocks");

    private final String table;

    BlockSet(String table) {
        this.table = table;
    }

    public String table() {
        return table;
    }
}

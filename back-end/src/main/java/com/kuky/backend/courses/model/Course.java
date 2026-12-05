package com.kuky.backend.courses.model;

/** One of the fixed course levels (A1, A2, B1, B2). Seeded by migration; never edited by the app. */
public record Course(String id, String name, int displayOrder) {}

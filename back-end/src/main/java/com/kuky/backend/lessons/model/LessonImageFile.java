package com.kuky.backend.lessons.model;

/** The stored bytes of a library image, for the public content endpoint. */
public record LessonImageFile(String contentType, int version, byte[] data) {}

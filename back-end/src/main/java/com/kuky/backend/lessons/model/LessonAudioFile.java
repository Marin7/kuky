package com.kuky.backend.lessons.model;

/** The stored bytes of a library audio clip, for the public content endpoint. */
public record LessonAudioFile(String contentType, int version, byte[] data) {}

package com.kuky.backend.lessons.dto;

/** Spec 090: one problem of an activity import document — where it is ({@code path}) and why. */
public record ImportProblem(String path, String message) {}

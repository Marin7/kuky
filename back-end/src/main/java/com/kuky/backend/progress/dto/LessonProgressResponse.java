package com.kuky.backend.progress.dto;

import java.util.List;
import java.util.UUID;

/** The pages of a lesson the signed-in account has completed, in page order. */
public record LessonProgressResponse(UUID lessonId, List<UUID> completedPageIds) {}

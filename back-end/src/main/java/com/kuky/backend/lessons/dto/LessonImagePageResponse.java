package com.kuky.backend.lessons.dto;

import java.util.List;

public record LessonImagePageResponse(List<LessonImageResponse> items, int page, int pageSize, long total) {}

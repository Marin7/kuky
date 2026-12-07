package com.kuky.backend.lessons.dto;

import java.util.List;

public record LessonAudioPageResponse(List<LessonAudioResponse> items, int page, int pageSize, long total) {}

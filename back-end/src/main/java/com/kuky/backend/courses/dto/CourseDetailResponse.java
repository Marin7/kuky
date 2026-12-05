package com.kuky.backend.courses.dto;

import java.util.List;

/** Public course page. {@code units} is always empty until the unit concept exists. */
public record CourseDetailResponse(String id, String name, List<Object> units) {}

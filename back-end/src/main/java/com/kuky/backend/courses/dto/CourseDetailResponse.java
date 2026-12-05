package com.kuky.backend.courses.dto;

import com.kuky.backend.units.dto.UnitResponse;

import java.util.List;

/** Public course page: the course's units in order ({@code []} when it has none). */
public record CourseDetailResponse(String id, String name, List<UnitResponse> units) {}

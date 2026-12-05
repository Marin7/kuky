package com.kuky.backend.units.dto;

import java.util.UUID;

/** Public view of a unit (course page). */
public record UnitResponse(UUID id, String title, String description) {}

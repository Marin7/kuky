package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * The page's complete arrangement: top-level rows top to bottom (each a left-to-right list of block
 * ids) plus, per group id, that group's own rows of children in the same shape. {@code groups} may
 * be omitted (= no children).
 */
public record PageLayoutRequest(@NotNull List<List<UUID>> rows,
                                Map<UUID, List<List<UUID>>> groups) {}

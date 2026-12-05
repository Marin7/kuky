package com.kuky.backend.lessons.dto;

import jakarta.validation.constraints.NotNull;

import java.util.List;
import java.util.UUID;

/** The page's complete arrangement: rows top to bottom, each a left-to-right list of block ids. */
public record PageLayoutRequest(@NotNull List<List<UUID>> rows) {}

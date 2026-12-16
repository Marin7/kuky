package com.kuky.backend.progress.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Spec 096: pages a visitor completed in this browser before signing in. Ids are strings so that a
 * malformed one is skipped instead of failing the whole request.
 */
public record BulkCompletionRequest(@NotNull @Size(max = BulkCompletionRequest.MAX_PAGE_IDS) List<String> pageIds) {

    public static final int MAX_PAGE_IDS = 1000;
}

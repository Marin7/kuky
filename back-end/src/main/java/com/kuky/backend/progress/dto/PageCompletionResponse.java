package com.kuky.backend.progress.dto;

import java.time.Instant;
import java.util.UUID;

/** A recorded page completion: when the signed-in account first completed the page. */
public record PageCompletionResponse(UUID pageId, Instant completedAt) {}

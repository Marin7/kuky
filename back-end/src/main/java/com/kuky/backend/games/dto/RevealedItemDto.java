package com.kuky.backend.games.dto;

import java.util.UUID;

public record RevealedItemDto(UUID id, String choice, String note, String form) {
}

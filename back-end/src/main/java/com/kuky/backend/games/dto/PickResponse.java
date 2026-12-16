package com.kuky.backend.games.dto;

import java.util.UUID;

public record PickResponse(boolean correct, UUID intruderId, String explanation) {
}

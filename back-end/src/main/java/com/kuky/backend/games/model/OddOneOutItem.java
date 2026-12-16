package com.kuky.backend.games.model;

import java.util.UUID;

/** One word or short phrase of an odd-one-out group (spec 095). */
public record OddOneOutItem(UUID id, String text) {
}

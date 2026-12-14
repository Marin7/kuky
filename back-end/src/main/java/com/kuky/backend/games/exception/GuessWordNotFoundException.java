package com.kuky.backend.games.exception;

public class GuessWordNotFoundException extends RuntimeException {
    public GuessWordNotFoundException() {
        super("Esta palabra ya no existe.");
    }
}

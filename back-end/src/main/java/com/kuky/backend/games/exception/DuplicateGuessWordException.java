package com.kuky.backend.games.exception;

public class DuplicateGuessWordException extends RuntimeException {
    public DuplicateGuessWordException() {
        super("Esa palabra ya está en el juego.");
    }
}

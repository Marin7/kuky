package com.kuky.backend.games.exception;

public class LetterWheelNotFoundException extends RuntimeException {
    public LetterWheelNotFoundException() {
        super("Esta rueda ya no existe.");
    }
}

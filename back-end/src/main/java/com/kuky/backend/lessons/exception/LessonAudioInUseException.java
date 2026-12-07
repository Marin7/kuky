package com.kuky.backend.lessons.exception;

import java.util.List;

public class LessonAudioInUseException extends RuntimeException {
    public LessonAudioInUseException(List<String> usages) {
        super(usages.isEmpty()
                ? "El audio se está usando en una página y no se puede eliminar."
                : "El audio se está usando y no se puede eliminar. Se usa en: "
                        + String.join(", ", usages) + ".");
    }
}

package com.kuky.backend.lessons.exception;

import java.util.List;

public class LessonImageInUseException extends RuntimeException {
    public LessonImageInUseException(List<String> usages) {
        super(usages.isEmpty()
                ? "La imagen se está usando en una página y no se puede eliminar."
                : "La imagen se está usando y no se puede eliminar. Úsala en: "
                        + String.join(", ", usages) + ".");
    }
}

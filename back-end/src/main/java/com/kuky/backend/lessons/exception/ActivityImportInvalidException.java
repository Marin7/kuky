package com.kuky.backend.lessons.exception;

import com.kuky.backend.lessons.dto.ImportProblem;

import java.util.List;

/** Spec 090: an activity import document that cannot be imported (422 {@code ACTIVITY_IMPORT_INVALID}). */
public class ActivityImportInvalidException extends RuntimeException {

    private final List<ImportProblem> problems;

    public ActivityImportInvalidException(List<ImportProblem> problems) {
        super(problems.isEmpty() ? "La actividad no es válida."
                : problems.get(0).path() + ": " + problems.get(0).message());
        this.problems = List.copyOf(problems);
    }

    public List<ImportProblem> getProblems() {
        return problems;
    }
}

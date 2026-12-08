package com.kuky.backend.exams.model;

/** Level the student wants to be examined at. */
public enum ExamLevel {
    A1("A1"),
    A2("A2"),
    A2_B1("A2/B1"),
    B1_B2("B1/B2"),
    B2_C1("B2/C1");

    private final String label;

    ExamLevel(String label) {
        this.label = label;
    }

    /** As written on the form, e.g. "A2/B1". */
    public String label() {
        return label;
    }
}

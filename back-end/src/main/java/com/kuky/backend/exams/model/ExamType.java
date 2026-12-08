package com.kuky.backend.exams.model;

/** Which exam the student sits: L1 (compulsory specialised-language course) or L2 (optional). */
public enum ExamType {
    L1("L1 – curs obligatoriu limbaj specializat"),
    L2("L2 – facultativ");

    private final String label;

    ExamType(String label) {
        this.label = label;
    }

    /** Romanian label, as shown to the student (emails, CSV). */
    public String label() {
        return label;
    }
}

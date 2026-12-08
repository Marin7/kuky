package com.kuky.backend.exams.model;

/** Year of study a public registrant declares: years 1–3 of a bachelor's (licență) or 1–2 of a master's. */
public enum StudyYear {
    LICENTA_1("Anul 1 – licență"),
    LICENTA_2("Anul 2 – licență"),
    LICENTA_3("Anul 3 – licență"),
    MASTER_1("Anul 1 – master"),
    MASTER_2("Anul 2 – master");

    private final String label;

    StudyYear(String label) {
        this.label = label;
    }

    /** Romanian label, as shown to the student (emails, CSV). */
    public String label() {
        return label;
    }
}

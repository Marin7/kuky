-- University exam registration zone (specs/058-exam-registration).
-- Fully independent of users/bookings: no foreign keys to any existing table.

CREATE TABLE exam_slots (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    starts_at   TIMESTAMPTZ  NOT NULL,
    classroom   VARCHAR(100) NOT NULL CHECK (btrim(classroom) <> ''),
    capacity    INTEGER      NOT NULL CHECK (capacity >= 1),
    created_at  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX exam_slots_starts_at_idx ON exam_slots (starts_at);

CREATE TABLE exam_registrations (
    id            UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id       UUID         NOT NULL REFERENCES exam_slots (id) ON DELETE CASCADE,
    first_name    VARCHAR(100) NOT NULL,
    last_name     VARCHAR(100) NOT NULL,
    -- Stored trimmed + lower-cased; "one upcoming seat per email" is enforced in
    -- ExamRegistrationService under an advisory lock (a partial unique index can't
    -- express "slot still upcoming", which depends on now()).
    email         VARCHAR(254) NOT NULL,
    -- Raw random token for the student's personal management link (research R3).
    manage_token  VARCHAR(64)  NOT NULL UNIQUE,
    source        VARCHAR(10)  NOT NULL CHECK (source IN ('PUBLIC', 'ADMIN')),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX exam_registrations_slot_idx ON exam_registrations (slot_id);
CREATE INDEX exam_registrations_email_idx ON exam_registrations (email);

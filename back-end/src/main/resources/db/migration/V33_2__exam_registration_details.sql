-- Extra registration details asked on the (Romanian) public exam page (specs/058-exam-registration).
-- Nullable only for registrations made before this migration; both the public endpoint and
-- the teacher's manual add require all five.

ALTER TABLE exam_registrations
    ADD COLUMN faculty         VARCHAR(150) CHECK (btrim(faculty) <> ''),
    ADD COLUMN specialization  VARCHAR(150) CHECK (btrim(specialization) <> ''),
    ADD COLUMN study_year      VARCHAR(10)
        CHECK (study_year IN ('LICENTA_1', 'LICENTA_2', 'LICENTA_3', 'MASTER_1', 'MASTER_2')),
    ADD COLUMN exam_type       VARCHAR(2)   CHECK (exam_type IN ('L1', 'L2')),
    ADD COLUMN exam_level      VARCHAR(5)
        CHECK (exam_level IN ('A1', 'A2', 'A2_B1', 'B1_B2', 'B2_C1'));

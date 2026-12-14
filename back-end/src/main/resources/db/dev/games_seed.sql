-- Dev-only seed data: sample words for the game "Adivina la palabra" (spec 091).
-- NOT a Flyway migration — never runs on the live site. Run manually against the local
-- kuky_dev database, e.g.:
--   psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
-- Safe to re-run: nothing is inserted when the game already has any word.

INSERT INTO guess_word_words (word, description, display_order)
SELECT v.word, v.description, v.n
FROM (VALUES
    ('MARIPOSA',  'Insecto con alas grandes y de colores que antes fue una oruga.', 0),
    ('CANCIÓN',   'Música con letra que se canta.', 1),
    ('PINGÜINO',  'Ave que no vuela, nada muy bien y vive en lugares fríos.', 2),
    ('ARCO IRIS', 'Arco de colores que aparece en el cielo cuando llueve y sale el sol.', 3)
) AS v(word, description, n)
WHERE NOT EXISTS (SELECT 1 FROM guess_word_words);

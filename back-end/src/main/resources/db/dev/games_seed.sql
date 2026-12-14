-- Dev-only seed data: sample content for the games "Adivina la palabra" (spec 091) and
-- "La rueda de letras" (spec 092).
-- NOT a Flyway migration — never runs on the live site. Run manually against the local
-- kuky_dev database, e.g.:
--   psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/games_seed.sql
-- Safe to re-run: nothing is inserted into a game that already has content.

INSERT INTO guess_word_words (word, description, display_order)
SELECT v.word, v.description, v.n
FROM (VALUES
    ('MARIPOSA',  'Insecto con alas grandes y de colores que antes fue una oruga.', 0),
    ('CANCIÓN',   'Música con letra que se canta.', 1),
    ('PINGÜINO',  'Ave que no vuela, nada muy bien y vive en lugares fríos.', 2),
    ('ARCO IRIS', 'Arco de colores que aparece en el cielo cuando llueve y sale el sol.', 3)
) AS v(word, description, n)
WHERE NOT EXISTS (SELECT 1 FROM guess_word_words);

-- Spec 092: one sample wheel for the game "La rueda de letras" (all 27 letters, beginner words).
-- Nothing is inserted when the game already has any wheel.
INSERT INTO letter_wheels (topic, letters, display_order)
SELECT 'Palabras básicas', CAST('[
  {"letter":"A","mode":"STARTS","word":"ÁRBOL","clue":"Planta grande con tronco, ramas y hojas."},
  {"letter":"B","mode":"STARTS","word":"BARCO","alternatives":["BUQUE","BARCA"],"clue":"Medio de transporte que navega por el mar."},
  {"letter":"C","mode":"STARTS","word":"CASA","clue":"Edificio donde vive una familia."},
  {"letter":"D","mode":"STARTS","word":"DIENTE","clue":"Está en la boca y lo usamos para morder."},
  {"letter":"E","mode":"STARTS","word":"ESCUELA","clue":"Lugar donde los niños aprenden con sus profesores."},
  {"letter":"F","mode":"STARTS","word":"FLOR","clue":"Parte de colores de una planta, a veces con buen olor."},
  {"letter":"G","mode":"STARTS","word":"GATO","clue":"Animal doméstico que hace «miau»."},
  {"letter":"H","mode":"STARTS","word":"HELADO","clue":"Postre frío y dulce, muy popular en verano."},
  {"letter":"I","mode":"STARTS","word":"ISLA","clue":"Tierra rodeada de agua por todas partes."},
  {"letter":"J","mode":"STARTS","word":"JARDÍN","clue":"Terreno con plantas y flores junto a una casa."},
  {"letter":"K","mode":"CONTAINS","word":"KIWI","clue":"Fruta pequeña, verde por dentro y marrón por fuera."},
  {"letter":"L","mode":"STARTS","word":"LUNA","clue":"Se ve en el cielo por la noche y gira alrededor de la Tierra."},
  {"letter":"M","mode":"STARTS","word":"MANZANA","clue":"Fruta roja o verde con la que se hace la sidra."},
  {"letter":"N","mode":"STARTS","word":"NARANJA","clue":"Fruta redonda con mucho zumo, del mismo color que su nombre."},
  {"letter":"Ñ","mode":"CONTAINS","word":"ESPAÑA","clue":"País donde está Madrid."},
  {"letter":"O","mode":"STARTS","word":"OJO","clue":"Parte del cuerpo con la que vemos."},
  {"letter":"P","mode":"STARTS","word":"PERRO","clue":"Animal doméstico que ladra."},
  {"letter":"Q","mode":"STARTS","word":"QUESO","clue":"Alimento hecho con leche; a los ratones les encanta."},
  {"letter":"R","mode":"STARTS","word":"RELOJ","clue":"Objeto que nos dice la hora."},
  {"letter":"S","mode":"STARTS","word":"SOL","clue":"Estrella que nos da luz y calor durante el día."},
  {"letter":"T","mode":"STARTS","word":"TREN","clue":"Transporte que va por vías y tiene vagones."},
  {"letter":"U","mode":"STARTS","word":"UVA","clue":"Fruta pequeña que crece en racimos; con ella se hace el vino."},
  {"letter":"V","mode":"STARTS","word":"VENTANA","clue":"Abertura en la pared por la que entra la luz."},
  {"letter":"W","mode":"CONTAINS","word":"SÁNDWICH","clue":"Dos trozos de pan con algo dentro."},
  {"letter":"X","mode":"CONTAINS","word":"TAXI","clue":"Coche que te lleva a un sitio y al que pagas el viaje."},
  {"letter":"Y","mode":"CONTAINS","word":"PLAYA","clue":"Lugar con arena junto al mar."},
  {"letter":"Z","mode":"STARTS","word":"ZAPATO","clue":"Lo llevamos en el pie para caminar."}
]' AS jsonb), 0
WHERE NOT EXISTS (SELECT 1 FROM letter_wheels);

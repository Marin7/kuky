-- Dev-only seed data: sample content for the games "Adivina la palabra" (spec 091),
-- "La rueda de letras" (spec 092), "¿El o la?" (spec 093), "¿Ser o estar?" (spec 094)
-- and "El intruso" (spec 095).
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

-- Spec 093: one sample word set for the game "¿El o la?" (beginner nouns with the usual traps).
-- Nothing is inserted when the game already has any set.
INSERT INTO choice_sort_sets (kind, topic, items, display_order)
SELECT 'GENDER', 'Primeras palabras', CAST('[
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000001","text":"mapa","choice":"EL","hint":"","note":"Termina en -a, pero es masculino."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000002","text":"mano","choice":"LA","hint":"","note":"Termina en -o, pero es femenina."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000003","text":"día","choice":"EL","hint":"","note":"Termina en -a, pero es masculino."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000004","text":"problema","choice":"EL","hint":"","note":"Las palabras en -ema de origen griego son masculinas."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000005","text":"foto","choice":"LA","hint":"","note":"Es la forma corta de «la fotografía»."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000006","text":"moto","choice":"LA","hint":"","note":"Es la forma corta de «la motocicleta»."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000007","text":"radio","choice":"LA","hint":"aparato","note":"Termina en -o, pero es femenina."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000008","text":"agua","choice":"EL","hint":"","note":"Es femenina, pero lleva el en singular: las aguas."},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000009","text":"águila","choice":"EL","hint":"","note":"Es femenina, pero lleva el en singular porque empieza por a tónica: las águilas."},
  {"id":"0d6f1a10-9301-4c1e-8a01-00000000000a","text":"cometa","choice":"EL","hint":"astronomía","note":"El cometa viaja por el espacio."},
  {"id":"0d6f1a10-9301-4c1e-8a01-00000000000b","text":"cometa","choice":"LA","hint":"juguete","note":"La cometa vuela con el viento."},
  {"id":"0d6f1a10-9301-4c1e-8a01-00000000000c","text":"sofá","choice":"EL","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-00000000000d","text":"canción","choice":"LA","hint":"","note":"Las palabras en -ción son femeninas."},
  {"id":"0d6f1a10-9301-4c1e-8a01-00000000000e","text":"corazón","choice":"EL","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-00000000000f","text":"nariz","choice":"LA","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000010","text":"lápiz","choice":"EL","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000011","text":"leche","choice":"LA","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000012","text":"coche","choice":"EL","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000013","text":"calle","choice":"LA","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000014","text":"árbol","choice":"EL","hint":"","note":""},
  {"id":"0d6f1a10-9301-4c1e-8a01-000000000015","text":"flor","choice":"LA","hint":"","note":""}
]' AS jsonb), 0
WHERE NOT EXISTS (SELECT 1 FROM choice_sort_sets WHERE kind = 'GENDER');

-- Spec 094: sample sets for the game "¿Ser o estar?".
-- Nothing is inserted when the game already has any set.
INSERT INTO choice_sort_sets (kind, topic, items, display_order)
SELECT 'SER_ESTAR', v.topic, v.items, v.n
FROM (VALUES
('Ser y estar básicos', CAST('[
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000001","text":"Madrid ___ en España.","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000002","text":"Yo ___ de Rumanía.","choice":"SER","hint":"","note":"ser: origen","serForm":"soy","estarForm":"estoy"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000003","text":"La sopa ___ fría.","choice":"ESTAR","hint":"temperatura","note":"estar: un estado que puede cambiar","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000004","text":"Mi hermana ___ médica.","choice":"SER","hint":"","note":"ser: profesión","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000005","text":"Hoy ___ lunes.","choice":"SER","hint":"","note":"ser: el día","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000006","text":"Juan ___ aburrido.","choice":"SER","hint":"carácter","note":"ser aburrido: no es divertido","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000007","text":"Juan ___ aburrido.","choice":"ESTAR","hint":"ahora","note":"estar aburrido: se aburre","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000008","text":"La puerta ___ abierta.","choice":"ESTAR","hint":"","note":"estar: resultado","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-000000000009","text":"La fiesta ___ en mi casa.","choice":"SER","hint":"","note":"ser: dónde ocurre un evento","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-00000000000a","text":"Nosotros ___ cansados.","choice":"ESTAR","hint":"","note":"estar: un estado","serForm":"somos","estarForm":"estamos"},
  {"id":"5e9e57a0-9401-4c1e-8a01-00000000000b","text":"___ las tres de la tarde.","choice":"SER","hint":"","note":"ser: la hora","serForm":"Son","estarForm":"Están"},
  {"id":"5e9e57a0-9401-4c1e-8a01-00000000000c","text":"El café ___ muy caliente.","choice":"ESTAR","hint":"","note":"estar: un estado","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-00000000000d","text":"Esta mesa ___ de madera.","choice":"SER","hint":"","note":"ser: material","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a01-00000000000e","text":"¿Dónde ___ los niños?","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"son","estarForm":"están"}
]' AS jsonb), 0),
('Descripciones y estados', CAST('[
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000001","text":"Mi abuelo ___ muy simpático.","choice":"SER","hint":"","note":"ser: carácter","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000002","text":"Hoy mi abuelo ___ enfermo.","choice":"ESTAR","hint":"","note":"estar: salud","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000003","text":"El cielo ___ nublado.","choice":"ESTAR","hint":"","note":"estar: un estado que puede cambiar","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000004","text":"El elefante ___ un animal muy grande.","choice":"SER","hint":"","note":"ser: definición","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000005","text":"Los niños ___ nerviosos por el examen.","choice":"ESTAR","hint":"","note":"estar: estado de ánimo","serForm":"son","estarForm":"están"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000006","text":"Mis ojos ___ verdes.","choice":"SER","hint":"","note":"ser: descripción física","serForm":"son","estarForm":"están"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000007","text":"La ventana ___ rota.","choice":"ESTAR","hint":"","note":"estar: resultado","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000008","text":"Mi ciudad ___ muy bonita.","choice":"SER","hint":"","note":"ser: descripción","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-000000000009","text":"¡Qué elegante ___ hoy, señora López!","choice":"ESTAR","hint":"","note":"estar: cómo se ve en este momento","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-00000000000a","text":"Las naranjas ___ ricas en vitamina C.","choice":"SER","hint":"","note":"ser: característica","serForm":"son","estarForm":"están"},
  {"id":"5e9e57a0-9401-4c1e-8a02-00000000000b","text":"El baño ___ ocupado.","choice":"ESTAR","hint":"","note":"estar: un estado","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a02-00000000000c","text":"Carlos ___ una persona tranquila.","choice":"SER","hint":"","note":"ser con un sustantivo","serForm":"es","estarForm":"está"}
]' AS jsonb), 1),
('Lugares, eventos y tiempo', CAST('[
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000001","text":"La estación ___ cerca de aquí.","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000002","text":"El concierto ___ en el parque.","choice":"SER","hint":"","note":"ser: dónde ocurre un evento","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000003","text":"Mis llaves ___ encima de la mesa.","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"son","estarForm":"están"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000004","text":"La reunión ___ a las diez.","choice":"SER","hint":"","note":"ser: cuándo ocurre un evento","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000005","text":"¿Dónde ___ la fiesta de Ana?","choice":"SER","hint":"","note":"ser: una fiesta es un evento","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000006","text":"¿Dónde ___ la farmacia?","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000007","text":"Mañana ___ domingo.","choice":"SER","hint":"","note":"ser: el día","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000008","text":"Ya ___ en verano.","choice":"ESTAR","hint":"","note":"estar en: estación, mes o fecha","serForm":"somos","estarForm":"estamos"},
  {"id":"5e9e57a0-9401-4c1e-8a03-000000000009","text":"Valencia ___ en la costa.","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-00000000000a","text":"La boda ___ en una iglesia antigua.","choice":"SER","hint":"","note":"ser: dónde ocurre un evento","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-00000000000b","text":"Ya ___ muy tarde.","choice":"SER","hint":"","note":"ser: la hora","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a03-00000000000c","text":"El museo ___ entre el banco y el cine.","choice":"ESTAR","hint":"","note":"estar: ubicación","serForm":"es","estarForm":"está"}
]' AS jsonb), 2),
('El significado cambia', CAST('[
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000001","text":"Pedro ___ listo.","choice":"SER","hint":"inteligente","note":"ser listo: inteligente","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000002","text":"Pedro ___ listo.","choice":"ESTAR","hint":"preparado","note":"estar listo: preparado","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000003","text":"La manzana ___ verde.","choice":"SER","hint":"color","note":"ser verde: el color","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000004","text":"La manzana ___ verde.","choice":"ESTAR","hint":"sin madurar","note":"estar verde: no está madura","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000005","text":"El niño ___ malo.","choice":"SER","hint":"carácter","note":"ser malo: se porta mal","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000006","text":"El niño ___ malo.","choice":"ESTAR","hint":"salud","note":"estar malo: enfermo","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000007","text":"La película ___ aburrida.","choice":"SER","hint":"cómo es","note":"ser aburrido: no es divertido","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000008","text":"Yo ___ aburrido.","choice":"ESTAR","hint":"cómo me siento","note":"estar aburrido: se aburre","serForm":"soy","estarForm":"estoy"},
  {"id":"5e9e57a0-9401-4c1e-8a04-000000000009","text":"Mi vecino ___ rico.","choice":"SER","hint":"dinero","note":"ser rico: tiene mucho dinero","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-00000000000a","text":"La tarta ___ muy rica.","choice":"ESTAR","hint":"sabor","note":"estar rico: sabe bien","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-00000000000b","text":"Ese profesor ___ muy orgulloso.","choice":"SER","hint":"arrogante","note":"ser orgulloso: arrogante","serForm":"es","estarForm":"está"},
  {"id":"5e9e57a0-9401-4c1e-8a04-00000000000c","text":"Marta ___ orgullosa de su hijo.","choice":"ESTAR","hint":"satisfecha","note":"estar orgulloso: sentirse satisfecho","serForm":"es","estarForm":"está"}
]' AS jsonb), 3)
) AS v(topic, items, n)
WHERE NOT EXISTS (SELECT 1 FROM choice_sort_sets WHERE kind = 'SER_ESTAR');

-- Spec 095: one sample set for the game "El intruso" (meaning, gender, verb groups, spelling,
-- ser/estar). Nothing is inserted when the game already has any set.
INSERT INTO odd_one_out_sets (topic, groups, display_order)
SELECT 'Mezcla', CAST('[
  {"id":"7a9d0000-0000-4000-8000-000001000000","items":[{"id":"7a9d0000-0000-4000-8000-000001000001","text":"perro"},{"id":"7a9d0000-0000-4000-8000-000001000002","text":"gato"},{"id":"7a9d0000-0000-4000-8000-000001000003","text":"mesa"},{"id":"7a9d0000-0000-4000-8000-000001000004","text":"caballo"}],"intruderId":"7a9d0000-0000-4000-8000-000001000003","explanation":"La mesa no es un animal."},
  {"id":"7a9d0000-0000-4000-8000-000002000000","items":[{"id":"7a9d0000-0000-4000-8000-000002000001","text":"el mapa"},{"id":"7a9d0000-0000-4000-8000-000002000002","text":"el día"},{"id":"7a9d0000-0000-4000-8000-000002000003","text":"la mano"},{"id":"7a9d0000-0000-4000-8000-000002000004","text":"el problema"}],"intruderId":"7a9d0000-0000-4000-8000-000002000003","explanation":"Las demás palabras terminan en -a pero son masculinas."},
  {"id":"7a9d0000-0000-4000-8000-000003000000","items":[{"id":"7a9d0000-0000-4000-8000-000003000001","text":"hablar"},{"id":"7a9d0000-0000-4000-8000-000003000002","text":"cantar"},{"id":"7a9d0000-0000-4000-8000-000003000003","text":"comer"},{"id":"7a9d0000-0000-4000-8000-000003000004","text":"bailar"}],"intruderId":"7a9d0000-0000-4000-8000-000003000003","explanation":"Comer es un verbo en -er; los demás, en -ar."},
  {"id":"7a9d0000-0000-4000-8000-000004000000","items":[{"id":"7a9d0000-0000-4000-8000-000004000001","text":"tener"},{"id":"7a9d0000-0000-4000-8000-000004000002","text":"hablar"},{"id":"7a9d0000-0000-4000-8000-000004000003","text":"ir"},{"id":"7a9d0000-0000-4000-8000-000004000004","text":"ser"}],"intruderId":"7a9d0000-0000-4000-8000-000004000002","explanation":"Hablar es regular; los demás son irregulares."},
  {"id":"7a9d0000-0000-4000-8000-000005000000","items":[{"id":"7a9d0000-0000-4000-8000-000005000001","text":"aver"},{"id":"7a9d0000-0000-4000-8000-000005000002","text":"haber"},{"id":"7a9d0000-0000-4000-8000-000005000003","text":"hacer"},{"id":"7a9d0000-0000-4000-8000-000005000004","text":"hablar"}],"intruderId":"7a9d0000-0000-4000-8000-000005000001","explanation":"«Aver» no existe: se escribe «haber» o «a ver»."},
  {"id":"7a9d0000-0000-4000-8000-000006000000","items":[{"id":"7a9d0000-0000-4000-8000-000006000001","text":"ser alto"},{"id":"7a9d0000-0000-4000-8000-000006000002","text":"ser médico"},{"id":"7a9d0000-0000-4000-8000-000006000003","text":"estar cansado"},{"id":"7a9d0000-0000-4000-8000-000006000004","text":"ser de Madrid"}],"intruderId":"7a9d0000-0000-4000-8000-000006000003","explanation":""}
]' AS jsonb), 0
WHERE NOT EXISTS (SELECT 1 FROM odd_one_out_sets);

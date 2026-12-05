-- Dev-only seed data: 12 units for each of the four courses (A1, A2, B1, B2).
-- NOT a Flyway migration — run manually against the local kuky_dev database, e.g.:
--   psql -U kuky -d kuky_dev -f back-end/src/main/resources/db/dev/units_seed.sql
-- Safe to re-run: a course that already has any unit is left untouched.

INSERT INTO units (course_id, display_order, title, description)
SELECT v.course_id, v.n, v.title, v.description
FROM (VALUES
    -- A1 ---------------------------------------------------------------------------------
    ('a1',  0, 'Saludos y presentaciones', 'Saluda, despídete y preséntate: nombre, origen y profesión.'),
    ('a1',  1, 'El alfabeto y los números', 'Deletrea palabras y usa los números del 0 al 100 en situaciones cotidianas.'),
    ('a1',  2, 'Países y nacionalidades', 'Habla de dónde eres y de dónde son otras personas.'),
    ('a1',  3, 'La familia', 'Describe a los miembros de tu familia con los posesivos.'),
    ('a1',  4, 'Descripciones físicas y carácter', 'Aprende los adjetivos básicos para describir personas.'),
    ('a1',  5, 'Verbos regulares en presente', 'Conjuga los verbos en -ar, -er e -ir para hablar de tus acciones.'),
    ('a1',  6, 'Ser, estar y tener', 'Distingue los tres verbos más frecuentes del español.'),
    ('a1',  7, 'La casa y los muebles', 'Nombra las habitaciones y los objetos de casa; usa hay y está.'),
    ('a1',  8, 'La rutina diaria', 'Cuenta qué haces cada día con verbos reflexivos y la hora.'),
    ('a1',  9, 'La comida y las bebidas', 'Pide en un restaurante y expresa gustos con gustar.'),
    ('a1', 10, 'De compras', 'Pregunta precios, colores y tallas en una tienda.'),
    ('a1', 11, 'La ciudad y las direcciones', 'Pregunta y da indicaciones para llegar a un lugar.'),
    -- A2 ---------------------------------------------------------------------------------
    ('a2',  0, 'Pretérito perfecto', 'Cuenta experiencias recientes con he, has, ha y los participios.'),
    ('a2',  1, 'Pretérito indefinido regular', 'Narra hechos terminados en el pasado con los verbos regulares.'),
    ('a2',  2, 'Pretérito indefinido irregular', 'Domina ser, ir, hacer, tener y otros verbos irregulares en pasado.'),
    ('a2',  3, 'Pretérito imperfecto', 'Describe cómo eran las cosas y qué hacías habitualmente.'),
    ('a2',  4, 'Contrastar pasados', 'Elige entre indefinido, imperfecto y perfecto al contar una historia.'),
    ('a2',  5, 'El futuro próximo y los planes', 'Habla de tus planes con ir a + infinitivo y marcadores de futuro.'),
    ('a2',  6, 'Comparativos y superlativos', 'Compara personas, lugares y objetos.'),
    ('a2',  7, 'Los viajes y el alojamiento', 'Reserva un hotel, compra billetes y resuelve problemas durante un viaje.'),
    ('a2',  8, 'La salud y el cuerpo', 'Explica síntomas en la consulta del médico y entiende recomendaciones.'),
    ('a2',  9, 'Pronombres de objeto directo e indirecto', 'Sustituye nombres por lo, la, le y combina pronombres.'),
    ('a2', 10, 'El imperativo afirmativo', 'Da instrucciones, consejos y recetas de forma clara.'),
    ('a2', 11, 'La ropa y la moda', 'Describe lo que llevas y opina sobre estilos y tendencias.'),
    -- B1 ---------------------------------------------------------------------------------
    ('b1',  0, 'Presente de subjuntivo', 'Forma el subjuntivo y úsalo con expresiones de deseo y emoción.'),
    ('b1',  1, 'Subjuntivo con verbos de opinión', 'Expresa opinión, duda y certeza con creo que y no creo que.'),
    ('b1',  2, 'El condicional', 'Da consejos y habla de situaciones hipotéticas con el condicional.'),
    ('b1',  3, 'Futuro simple y probabilidad', 'Haz predicciones y expresa suposiciones con el futuro.'),
    ('b1',  4, 'Pretérito pluscuamperfecto', 'Sitúa acciones anteriores a otro momento del pasado.'),
    ('b1',  5, 'El imperativo negativo', 'Prohíbe y aconseja con el imperativo negativo y los pronombres.'),
    ('b1',  6, 'Oraciones de relativo', 'Une ideas con que, quien, donde y lo que para dar más información.'),
    ('b1',  7, 'Por y para', 'Aprende los usos principales de las dos preposiciones más confusas.'),
    ('b1',  8, 'Hablar del trabajo', 'Describe tu profesión, escribe un correo formal y prepara una entrevista.'),
    ('b1',  9, 'Medio ambiente y sociedad', 'Debate sobre temas actuales con vocabulario de actualidad.'),
    ('b1', 10, 'Estilo indirecto', 'Transmite lo que han dicho otras personas cambiando tiempos y marcadores.'),
    ('b1', 11, 'Cultura y tradiciones hispanas', 'Explora fiestas, costumbres y gastronomía de España y Latinoamérica.'),
    -- B2 ---------------------------------------------------------------------------------
    ('b2',  0, 'Imperfecto de subjuntivo', 'Forma y usa el imperfecto de subjuntivo en frases subordinadas.'),
    ('b2',  1, 'Oraciones condicionales', 'Expresa condiciones reales, posibles e imposibles con si.'),
    ('b2',  2, 'La voz pasiva y la pasiva refleja', 'Cambia el foco de la oración y elige la estructura más natural.'),
    ('b2',  3, 'Conectores del discurso', 'Organiza argumentos con sin embargo, no obstante, por consiguiente y más.'),
    ('b2',  4, 'Expresar hipótesis y deseos irreales', 'Habla de lo que ojalá hubiera pasado y de lo que habrías hecho.'),
    ('b2',  5, 'Perífrasis verbales', 'Matiza la acción con acabar de, seguir, llevar y volver a.'),
    ('b2',  6, 'Subjuntivo en oraciones concesivas y finales', 'Domina aunque, a pesar de que, para que y a fin de que.'),
    ('b2',  7, 'Expresiones idiomáticas', 'Enriquece tu español con refranes y frases hechas de uso diario.'),
    ('b2',  8, 'Registros formal e informal', 'Adapta tu lenguaje a la situación, desde un mensaje a un amigo a una carta formal.'),
    ('b2',  9, 'Argumentar y debatir', 'Defiende una opinión, rebate ideas y negocia un acuerdo.'),
    ('b2', 10, 'Textos periodísticos y literarios', 'Lee y analiza noticias, reportajes y fragmentos de obras en español.'),
    ('b2', 11, 'Preparación del DELE B2', 'Practica las cuatro destrezas con modelos del examen oficial.')
) AS v(course_id, n, title, description)
WHERE NOT EXISTS (SELECT 1 FROM units u WHERE u.course_id = v.course_id);

// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 5: Preguntar y decir la dirección/localización — ¿Dónde está? Preguntar y decir dónde está un lugar.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "085ec0dd-cb28-41c5-a463-9d6ac7c49d6d",
  pages: [
    slide("donde-esta", "Perdone, ¿dónde está…?", [
      ["ubicacion-pregunta", "### Preguntar\n**Perdone, ¿dónde está** el hotel Sol?"],
      ["ubicacion-direccion", "### Responder\n**Está en** la calle Mayor, **número** 12."],
    ], [["Perdone", "Scuzați-mă (formal)", "Excuse me (formal)"], ["Perdona", "Scuză-mă (informal)", "Excuse me (informal)"], ["¿Dónde está?", "Unde este?", "Where is it?"], ["la dirección", "adresa", "the address"], ["el número", "numărul", "the number"]]),
    slide("cerca-lejos", "¿Cerca o lejos?", [
      ["ubicacion-cerca", "### cerca\nEl hotel está **cerca**: a dos minutos a pie."],
      ["ubicacion-lejos", "### lejos\nEl hotel está **lejos**: a una hora a pie."],
    ], [["cerca", "aproape", "near"], ["lejos", "departe", "far"], ["a dos minutos a pie", "la două minute pe jos", "two minutes on foot"], ["una hora", "o oră", "one hour"]]),
    slide("izquierda-derecha", "¿Izquierda o derecha?", [
      ["ubicacion-izquierda", "### a la izquierda\nEstá **a la izquierda**."],
      ["ubicacion-derecha", "### a la derecha\nEstá **a la derecha**."],
    ], [["a la izquierda", "la stânga", "on the left"], ["a la derecha", "la dreapta", "on the right"]]),
    cards("di-la-frase", "¿Dónde está?", [["ubicacion-cerca", "Está cerca."], ["ubicacion-lejos", "Está lejos."], ["ubicacion-izquierda", "Está a la izquierda."], ["ubicacion-derecha", "Está a la derecha."], ["ubicacion-direccion", "Está en la calle Mayor, número 12."], ["lugar-plaza", "Está en la plaza."]], [["la plaza", "piața", "the square"]], "¿Dónde está?"),
    pairs("une", "Une el dibujo y la frase", [["ubicacion-lejos", "Está lejos."], ["ubicacion-derecha", "Está a la derecha."], ["ubicacion-cerca", "Está cerca."], ["ubicacion-izquierda", "Está a la izquierda."]], "¡Muy bien! Cerca = pocos minutos. Lejos = muchos minutos."),
    groups("cerca-o-lejos", "¿Cerca o lejos?", [["Está cerca", "ubicacion-cerca", "a dos minutos a pie", "en esta calle", "a 100 metros"], ["Está lejos", "ubicacion-lejos", "a 50 kilómetros", "a dos horas en tren", "en otro país"]], "100 metros es poco; 50 kilómetros es mucho.",
      { vocab: [["el metro (100 metros)", "metrul (100 de metri)", "the metre"], ["en otro país", "în altă țară", "in another country"]] }),
    groups("preguntar-responder", "¿Pregunta o respuesta?", [["Preguntar", null, "¿Dónde está el museo?", "¿Está lejos?", "¿Hay un banco cerca?", "¿Cuál es la dirección?"], ["Responder", null, "Está en la plaza.", "No, está cerca.", "Sí, hay uno a la derecha.", "Calle Mayor, número 12."]], "Las preguntas llevan «¿» y «?».",
      { description: "Arrastra cada frase a su grupo.", vocab: [["¿Cuál es la dirección?", "Care este adresa?", "What is the address?"], ["Hay uno", "Este unul", "There is one"]] }),
    ask("hay-o-esta", "¿Hay o está?", [
      ["lugar-banco", "Perdone, ¿___ un banco cerca?", ["hay", "está", "es"], "Un banco (no sé cuál): ¿hay un banco?"],
      ["cosa-museo", "Perdone, ¿dónde ___ el museo?", ["está", "hay", "es"], "El museo (uno, este): ¿dónde está?"],
      ["lugar-farmacia", "¿___ una farmacia en esta calle?", ["Hay", "Está", "Es"], "Una farmacia: ¿hay una farmacia?"],
      ["cosa-estacion", "¿La estación ___ lejos?", ["está", "hay", "es"], "La estación está lejos o cerca."],
    ], { description: "Elige el verbo.", vocab: [["no sé cuál", "nu știu care", "I don't know which one"]] }),
    ask("mira-el-mapa", "Tú eres el punto azul", [
      [null, "### ¿Dónde está el parque?", ["A la izquierda", "A la derecha"], "El parque está a la izquierda del punto azul."],
      [null, "### ¿Dónde está el supermercado?", ["A la derecha", "A la izquierda"], "El supermercado está a la derecha."],
      [null, "### ¿Qué está más lejos?", ["La estación", "El parque", "El supermercado"], "La estación está arriba, lejos del punto azul."],
      [null, "### ¿Qué está cerca?", ["El parque", "El hotel", "La estación"], "El parque está al lado: ¡muy cerca!"],
    ], { top: "plano-ciudad", description: "Mira el mapa y elige.", vocab: [["el punto azul", "punctul albastru", "the blue dot"]] }),
    pairs("pregunta-respuesta", "Pregunta y respuesta", [["¿Dónde está el cine?", "Está en la plaza."], ["¿Está lejos?", "No, a dos minutos a pie."], ["¿Hay un café en esta calle?", "Sí, hay uno muy bueno."], ["¿Cuál es tu dirección?", "Calle Mayor, número 12."], ["¡Muchas gracias!", "¡De nada!"]], "Después de «gracias», «de nada».",
      { vocab: [["De nada", "Cu plăcere", "You're welcome"]] }),
    order("en-la-calle", "Paula pregunta", "ubicacion-pregunta", ["— Perdone, ¿dónde está el museo?", "— Está en la plaza Mayor.", "— ¿Está lejos?", "— No, está cerca: a cinco minutos.", "— ¡Muchas gracias!", "— De nada. ¡Adiós!"], "Primero, «perdone». Al final, «gracias» y «de nada»."),
    write("escribe", "Escribe la palabra", [["ubicacion-cerca", "El hotel está ___.", ["cerca"]], ["ubicacion-lejos", "El hotel está ___.", ["lejos"]], ["ubicacion-derecha", "Está a la ___.", ["derecha"]], ["ubicacion-izquierda", "Está a la ___.", ["izquierda"]], ["ubicacion-direccion", "Está en la ___ Mayor.", ["calle"]], ["ubicacion-direccion", "Es el número ___.", ["12", "doce"]]], "¡Genial! ¿Y tú? ¿Cuál es tu dirección?"),
    errors("que-esta-mal", ["ubicacion-pregunta", "ubicacion-lejos"], ["Perdone, ¿dónde está el hotel?", "Está a la derecha", "¿Hay un banco cerca?"], { "¿Dónde hay la estación?": "¿Dónde está la estación?", "Está a el izquierda": "Está a la izquierda", "El museo es lejos": "El museo está lejos" }, "¿Dónde está…?, a la izquierda y está lejos."),
  ],
};

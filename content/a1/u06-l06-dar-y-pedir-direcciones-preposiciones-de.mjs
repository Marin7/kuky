// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 6: Dar y pedir direcciones: preposiciones de lugar — Cómo llegar a un lugar: al lado de, delante de, detrás de.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "5aad7b82-4e12-4960-82ba-ea1520b07877",
  pages: [
    slide("donde-esta-chica", "¿Dónde está Chica?", [
      ["posicion-delante", "Está **delante de** la maleta."], ["posicion-detras", "Está **detrás de** la maleta."], ["posicion-al-lado", "Está **al lado de** la maleta."],
    ], [["delante de", "în fața (cuiva / a ceva)", "in front of"], ["detrás de", "în spatele", "behind"], ["al lado de", "lângă", "next to"], ["la maleta", "valiza", "the suitcase"]]),
    slide("mas-lugares", "Encima, debajo, entre", [
      ["posicion-encima", "Está **encima de** la mesa."], ["posicion-debajo", "Está **debajo de** la mesa."], ["posicion-entre", "Está **entre** las maletas."],
    ], [["encima de", "pe, deasupra", "on, on top of"], ["debajo de", "sub", "under"], ["entre", "între", "between"], ["la mesa", "masa", "the table"]]),
    cards("di-donde", "Di dónde está", [["posicion-encima", "encima de la mesa"], ["posicion-debajo", "debajo de la mesa"], ["posicion-al-lado", "al lado de la maleta"], ["posicion-delante", "delante de la maleta"], ["posicion-detras", "detrás de la maleta"], ["posicion-entre", "entre las maletas"]], [], "¿Dónde está Chica?"),
    pairs("une", "Une el dibujo y la palabra", [["posicion-entre", "entre"], ["posicion-debajo", "debajo de"], ["posicion-detras", "detrás de"], ["posicion-encima", "encima de"], ["posicion-al-lado", "al lado de"], ["posicion-delante", "delante de"]], "«Entre» no lleva «de»: entre las maletas."),
    slide("enfrente-del", "Enfrente de… y del", [
      ["posicion-enfrente", "### enfrente de\nLa casa está **enfrente del** hotel."],
      [null, "### de + el = del\nal lado **del** hotel\n\n### de + la = de la\nal lado **de la** casa"],
    ], [["enfrente de", "vizavi de", "opposite"], ["de + el = del", "(contracție)", "of the (masculine)"]]),
    groups("del-o-de-la", "¿Del o de la?", [["al lado del…", null, "museo", "banco", "parque", "cine"], ["al lado de la…", null, "farmacia", "plaza", "estación", "iglesia"]], "El museo → del museo. La plaza → de la plaza."),
    ask("mira-el-mapa", "Mira el mapa", [
      [null, "### ¿Dónde está el banco?", ["Entre el museo y el café", "Al lado del cine", "Detrás del supermercado"], "Museo, banco, café: el banco está entre los dos."],
      [null, "### ¿Dónde está la farmacia?", ["Al lado del cine", "Al lado del hotel", "Entre el museo y el café"], "La farmacia y el cine están juntos."],
      [null, "### ¿Qué hay enfrente del parque?", ["El museo, el banco y el café", "La estación", "El cine"], "Al otro lado de la calle están el museo, el banco y el café."],
      [null, "### ¿Qué hay enfrente del cine?", ["El supermercado", "El hotel", "El parque"], "El supermercado está al otro lado de la calle."],
    ], { top: "plano-ciudad", description: "Mira el mapa y elige.", vocab: [["al otro lado de la calle", "pe partea cealaltă a străzii", "across the street"], ["juntos", "împreună, alături", "together"]] }),
    cards("direcciones", "¿Cómo llego?", [["giro-recto", "Sigue todo recto."], ["giro-derecha", "Gira a la derecha."], ["giro-izquierda", "Gira a la izquierda."], ["giro-cruzar", "Cruza la calle."], ["giro-primera", "la primera calle a la derecha"], ["giro-segunda", "la segunda calle a la derecha"]],
      [["¿Cómo llego?", "Cum ajung?", "How do I get there?"], ["Sigue todo recto", "Mergi drept înainte", "Go straight on"], ["Gira", "Întoarce, ia-o", "Turn"], ["Cruza la calle", "Traversează strada", "Cross the street"], ["la primera calle", "prima stradă", "the first street"], ["la segunda calle", "a doua stradă", "the second street"]], "¿Cómo llego?"),
    pairs("une-direcciones", "Une el mapa y la frase", [["giro-izquierda", "Gira a la izquierda."], ["giro-recto", "Sigue todo recto."], ["giro-cruzar", "Cruza la calle."], ["giro-derecha", "Gira a la derecha."]], "¡Perfecto! Ahora no te pierdes.", { vocab: [["No te pierdes", "Nu te rătăcești", "You don't get lost"]] }),
    ask("sigue-la-flecha", "Sigue la flecha roja", [
      ["plano-ruta-hotel", "Gira a la izquierda en la segunda calle. ¿Qué hay allí?", ["El hotel", "El parque", "El cine"], "La segunda calle a la izquierda: ¡el hotel!"],
      ["plano-ruta-cine", "¿Cómo llego al cine?", ["La primera calle a la derecha", "La primera calle a la izquierda", "La segunda calle a la derecha"], "Primera calle, a la derecha: el cine."],
      ["plano-ruta-estacion", "¿Cómo llego a la estación?", ["La segunda calle a la derecha", "La primera calle a la derecha", "La segunda calle a la izquierda"], "Segunda calle, a la derecha: la estación."],
      ["giro-cruzar", "El café está al otro lado.", ["Cruza la calle.", "Gira a la derecha.", "Gira a la izquierda."], "Al otro lado de la calle: cruza."],
    ], { vocab: [["la flecha roja", "săgeata roșie", "the red arrow"]] }),
    order("como-llego", "Martin busca la estación", "plano-ruta-estacion", ["— Perdona, ¿cómo llego a la estación?", "— Primero, sigue todo recto.", "— Vale, todo recto. ¿Y después?", "— Gira en la segunda calle.", "— ¿A la izquierda o a la derecha?", "— A la derecha. Está enfrente del cine.", "— ¡Muchas gracias!"], "Todo recto, la segunda calle, a la derecha: ¡la estación!", { vocab: [["Vale", "Bine, OK", "OK"], ["busca", "caută", "he / she looks for"]] }),
    write("escribe", "Escribe la palabra", [["posicion-encima", "Chica está ___ de la mesa.", ["encima"]], ["posicion-debajo", "Chica está ___ de la mesa.", ["debajo"]], ["posicion-entre", "Chica está ___ las maletas.", ["entre"]], ["posicion-detras", "Chica está ___ de la maleta.", ["detrás"]], ["giro-recto", "Sigue todo ___.", ["recto"]], ["giro-izquierda", "Gira a la ___.", ["izquierda"]]], "«Detrás» tiene acento en la á."),
    errors("que-esta-mal", ["posicion-al-lado", "posicion-encima"], ["Chica está encima de la mesa", "El banco está entre el museo y el café", "Sigue todo recto"], { "Está al lado de el hotel": "Está al lado del hotel", "Chica está delante la maleta": "Chica está delante de la maleta", "Gira a derecha": "Gira a la derecha" }, "de + el = del; delante de; a la derecha."),
  ],
};

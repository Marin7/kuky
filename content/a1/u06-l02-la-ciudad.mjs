// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 2: La ciudad — Los lugares de la ciudad.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "ab399bf0-0338-46ef-a132-4e5b80fd985c",
  pages: [
    slide("mi-ciudad", "Mi ciudad", [
      ["cosa-ciudad", "### La ciudad\nEn mi ciudad **hay**…"],
      ["lugar-plaza", "### Una plaza\nLa plaza **es** grande."],
      ["lugar-parque", "### Un parque\nEl parque **está** en el centro."],
    ], [["la ciudad", "orașul", "the city"], ["la plaza", "piața (spațiu deschis)", "the square"], ["el parque", "parcul", "the park"], ["el centro", "centrul", "the centre"]]),
    cards("lugares-1", "Lugares de la ciudad (1)", [["lugar-plaza", "la plaza"], ["lugar-parque", "el parque"], ["lugar-calle", "la calle"], ["lugar-iglesia", "la iglesia"], ["lugar-escuela", "la escuela"], ["lugar-biblioteca", "la biblioteca"]],
      [["el lugar", "locul", "the place"], ["la calle", "strada", "the street"], ["la iglesia", "biserica", "the church"], ["la escuela", "școala", "the school"], ["la biblioteca", "biblioteca", "the library"]]),
    cards("lugares-2", "Lugares de la ciudad (2)", [["lugar-mercado", "el mercado"], ["lugar-supermercado", "el supermercado"], ["lugar-panaderia", "la panadería"], ["lugar-restaurante", "el restaurante"], ["lugar-farmacia", "la farmacia"], ["lugar-hospital", "el hospital"], ["lugar-banco", "el banco"]],
      [["el mercado", "piața (de alimente)", "the market"], ["el supermercado", "supermarketul", "the supermarket"], ["la panadería", "brutăria", "the bakery"], ["el restaurante", "restaurantul", "the restaurant"], ["la farmacia", "farmacia", "the pharmacy"], ["el hospital", "spitalul", "the hospital"], ["el banco", "banca", "the bank"]]),
    pairs("une", "Une el dibujo y la palabra", [["lugar-farmacia", "la farmacia"], ["lugar-iglesia", "la iglesia"], ["lugar-mercado", "el mercado"], ["lugar-hospital", "el hospital"], ["lugar-biblioteca", "la biblioteca"], ["lugar-panaderia", "la panadería"], ["lugar-banco", "el banco"], ["lugar-escuela", "la escuela"]],
      "¡Muy bien! En la panadería hay pan; en la biblioteca hay libros."),
    groups("un-o-una", "¿Un o una?", [["En la ciudad hay un…", null, "parque", "mercado", "banco", "hospital", "restaurante"], ["En la ciudad hay una…", null, "plaza", "iglesia", "farmacia", "panadería", "biblioteca"]], "El parque → un parque. La plaza → una plaza."),
    pairs("que-hago", "¿Qué hago en…?", [["lugar-biblioteca", "Leo un libro."], ["lugar-parque", "Paseo con un perro."], ["lugar-restaurante", "Como una paella."], ["lugar-panaderia", "Compro pan."], ["lugar-escuela", "Hablo con la profesora."], ["lugar-mercado", "Compro naranjas."]],
      "En la panadería compro pan; en el mercado, naranjas.", { vocab: [["compro", "cumpăr", "I buy"], ["el pan", "pâinea", "the bread"], ["leo", "citesc", "I read"], ["paseo", "mă plimb", "I walk"]] }),
    ask("adonde-va", "¿Adónde va?", [
      ["estar-enfermo", "Martin está enfermo. Va…", ["al hospital", "al cine", "a la panadería"], "Estoy enfermo: voy al hospital."],
      ["rutina-desayunar", "Paula quiere pan. Va…", ["a la panadería", "a la farmacia", "al banco"], "El pan está en la panadería."],
      ["cosa-libro", "Paula quiere un libro. Va…", ["a la biblioteca", "al mercado", "al hospital"], "En la biblioteca hay muchos libros."],
      ["comida-paella", "Martin quiere una paella. Va…", ["al restaurante", "al banco", "a la escuela"], "¡Mmm! La paella está en el restaurante."],
    ], { vocab: [["quiere", "vrea", "he / she wants"], ["¿Adónde va?", "Unde merge?", "Where is he / she going?"], ["a + el = al", "la (masculin)", "to the (masculine)"]] }),
    groups("al-o-a-la", "¿Al o a la?", [["Voy al…", null, "parque", "supermercado", "museo", "hospital"], ["Voy a la…", null, "farmacia", "plaza", "biblioteca", "iglesia"]], "a + el = al: voy al parque. a + la = a la: voy a la plaza."),
    ask("mira-el-mapa", "Mira el mapa", [
      [null, "### ¿Hay un hospital?", ["No, no hay.", "Sí, hay uno."], "En el mapa hay una farmacia, pero no hay hospital."],
      [null, "### ¿Qué hay en el centro?", ["Hay un banco.", "Hay una iglesia.", "Hay un mercado."], "En el centro hay un museo, un banco, un café, una farmacia y un cine."],
      [null, "### ¿Hay una estación?", ["Sí, hay una.", "No, no hay."], "¡Sí! La estación está arriba, con el tren."],
      [null, "### ¿Qué hay abajo?", ["Un parque y un supermercado", "Un parque y un hotel", "Un cine y un café"], "Abajo están el parque y el supermercado."],
    ], { top: "plano-ciudad", description: "Este es el mapa de la ciudad. Elige.", vocab: [["arriba", "sus", "at the top"], ["abajo", "jos", "at the bottom"], ["en el centro", "în centru", "in the centre"]] }),
    order("el-dia-de-paula", "El día de Paula en la ciudad", null, ["Son las nueve. Compro pan.", "Son las diez. Voy al museo.", "Son las dos. Como en un restaurante.", "Son las cinco. Paseo por el parque.", "Son las ocho. Voy al cine."],
      "Nueve, diez, dos, cinco, ocho: ¡qué día!", { description: "Ordena el día: primero, por la mañana.", vocab: [["por el parque", "prin parc", "through the park"]] }),
    write("escribe", "Escribe el lugar", [["lugar-parque", "el ___", ["parque", "el parque"]], ["lugar-plaza", "la ___", ["plaza", "la plaza"]], ["lugar-farmacia", "la ___", ["farmacia", "la farmacia"]], ["lugar-hospital", "el ___", ["hospital", "el hospital"]], ["lugar-iglesia", "la ___", ["iglesia", "la iglesia"]], ["lugar-supermercado", "el ___", ["supermercado", "el supermercado"]]],
      "¡Perfecto! «Hospital» se escribe con hache, pero la hache no suena."),
    errors("que-esta-mal", ["lugar-plaza", "lugar-panaderia"], ["En la plaza hay una iglesia", "Compro pan en la panadería", "Voy a la biblioteca"], { "Voy a el parque": "Voy al parque", "La hospital es grande": "El hospital es grande", "Hay una mercado": "Hay un mercado" },
      "a + el = al parque; el hospital; un mercado."),
  ],
};

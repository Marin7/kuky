// A1 · Unidad 5 (De compras juntos) · Lección 8: De compras en España: marcas españolas — Marcas españolas conocidas.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "marca-tienda": "Una tienda con un abrigo y un vestido", "marca-caramelo": "Dos caramelos con palo, rojo y verde", "marca-coche": "Un coche rojo", "marca-bolso": "Un bolso marrón",
  "marca-almacenes": "Un edificio grande con ropa, zapatos, bolsos y caramelos", "marca-supermercado": "Fruta, leche, pan y un carrito",
  "marca-mapa": "Mapa de España con A Coruña, Madrid, Barcelona, Valencia y Mallorca", "marca-mapa-numeros": "Mapa de España con los números del 1 al 5",
  "ropa-zapatos": "Dos zapatos marrones", "lleva-vestido": "Paula con un vestido rojo",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back, label = "¿Qué es?") => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];
const PERSONA = {
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos", "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
};
const who = (p) => img(`persona-${p}-q`, PERSONA[`persona-${p}-q`]);

export default {
  lesson: "48fdc450-2f8e-494b-b5ed-64db11b5b655",
  pages: [
    {
      key: "tres-marcas",
      title: "¿Conoces estas marcas?",
      description: "",
      slide: true,
      vocab: [["la marca", "marca, brandul", "the brand"], ["la ropa", "hainele", "clothes"], ["el caramelo", "bomboana", "the sweet"], ["el coche", "mașina", "the car"], ["¡Son españolas!", "Sunt spaniole!", "They're Spanish!"]],
      rows: [
        [
          group([[pic("marca-tienda")], ["### Zara\nEs una marca de **ropa**."]]),
          group([[pic("marca-caramelo")], ["### Chupa Chups\nEs una marca de **caramelos**."]]),
          group([[pic("marca-coche")], ["### SEAT\nEs una marca de **coches**."]]),
        ],
        ["¡Son españolas!"],
      ],
    },
    {
      key: "que-venden",
      title: "¿Qué venden?",
      description: "Lee la marca. Después, toca la tarjeta.",
      vocab: [["vender", "a vinde", "to sell"], ["los zapatos", "pantofii", "the shoes"], ["los bolsos", "gențile", "the handbags"], ["el supermercado", "supermarketul", "the supermarket"], ["los grandes almacenes", "magazinul universal", "the department store"]],
      rows: [
        [flip("marca-tienda", "ropa · A Coruña", "Zara"), flip("lleva-vestido", "ropa · Barcelona", "Mango"), flip("ropa-zapatos", "zapatos · Mallorca", "Camper"), flip("marca-bolso", "bolsos · Madrid", "Loewe")],
        [flip("marca-caramelo", "caramelos · Barcelona", "Chupa Chups"), flip("marca-coche", "coches · Barcelona", "SEAT"), flip("marca-supermercado", "supermercado · Valencia", "Mercadona"), flip("marca-almacenes", "grandes almacenes · Madrid", "El Corte Inglés")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la marca",
      description: "Haz clic en un dibujo y después en su marca.",
      rows: [
        ["marca-coche", "ropa-zapatos", "marca-supermercado"].map(pic),
        ["marca-tienda", "marca-caramelo", "marca-bolso"].map(pic),
        ["Zara", "SEAT", "Loewe", "Camper", "Chupa Chups", "Mercadona"].map((w) => word(w)),
        [
          match({
            pairs: [["marca-coche", "SEAT"], ["ropa-zapatos", "Camper"], ["marca-supermercado", "Mercadona"], ["marca-tienda", "Zara"], ["marca-caramelo", "Chupa Chups"], ["marca-bolso", "Loewe"]],
            explanation: "¡Muy bien! Seis marcas y todas son de España.",
          }),
        ],
      ],
    },
    {
      key: "de-donde-son",
      title: "¿De dónde son?",
      description: "",
      vocab: [["¿De dónde es?", "De unde este?", "Where is it from?"], ["la isla", "insula", "the island"]],
      rows: [
        [
          pic("marca-mapa"),
          "- Zara es de **A Coruña**.\n- Loewe es de **Madrid**.\n- SEAT es de **Barcelona**.\n- Mercadona es de **Valencia**.\n- Camper es de **Mallorca**, una isla.",
        ],
      ],
    },
    {
      key: "el-mapa",
      title: "Las marcas en el mapa",
      description: "Mira el mapa y arrastra la marca a su número.",
      rows: [
        [
          pic("marca-mapa-numeros"),
          group([[box("1: A Coruña", { id: "n1" })], [box("2: Madrid", { id: "n2" })], [box("3: Barcelona", { id: "n3" })], [box("4: Valencia", { id: "n4" })], [box("5: Mallorca", { id: "n5" })]]),
        ],
        [group([["Mercadona", "Camper", "Zara", "SEAT", "Loewe"].map((w) => word(w))])],
        [
          drag({
            items: ["Mercadona", "Camper", "Zara", "SEAT", "Loewe"],
            targets: [["n1", "Zara"], ["n2", "Loewe"], ["n3", "SEAT"], ["n4", "Mercadona"], ["n5", "Camper"]],
            explanation: "¡Genial! Camper es de una isla: Mallorca.",
          }),
        ],
      ],
    },
    {
      key: "grupos",
      title: "¿Ropa, comida o coches?",
      description: "Arrastra cada marca a su grupo.",
      vocab: [["la comida", "mâncarea", "food"]],
      rows: [
        [
          group([[pic("lleva-vestido")], ["### Ropa y zapatos"]], { id: "g-ropa" }),
          group([[pic("marca-supermercado")], ["### Comida y caramelos"]], { id: "g-comida" }),
          group([[pic("marca-coche")], ["### Coches"]], { id: "g-coches" }),
        ],
        ["Mercadona", "Mango", "SEAT", "Camper", "Chupa Chups", "Zara"].map((w) => word(w)),
        [
          classify({
            categories: [["g-ropa", "Mango", "Camper", "Zara"], ["g-comida", "Mercadona", "Chupa Chups"], ["g-coches", "SEAT"]],
            explanation: "¡Perfecto! Mango no es fruta aquí: ¡es una marca de ropa!",
          }),
        ],
      ],
    },
    {
      key: "adonde-vas",
      title: "¿Dónde compro?",
      description: "Lee y elige la marca.",
      rows: [
        ...askRow([
          ["q1", [["### Paula\nBusco zapatos para pasear."]], ["Camper", "SEAT", "Chupa Chups"], [1, 0, 2], "Camper vende zapatos."],
          ["q2", [["### Martin\nCompro naranjas, pan y queso."]], ["Mercadona", "Zara", "Loewe"], [2, 1, 0], "Mercadona es un supermercado: hay comida."],
        ]),
        ...askRow([
          ["q3", [["### Paula\nBusco una falda."]], ["Mango", "SEAT", "Mercadona"], [1, 2, 0], "Mango vende ropa."],
          ["q4", [["### Martin\nBusco ropa, libros y una lámpara: ¡todo aquí!"]], ["El Corte Inglés", "Camper", "Chupa Chups"], [2, 0, 1], "El Corte Inglés es muy grande: hay de todo."],
        ]),
      ],
      vocab: [["la naranja", "portocala", "the orange"], ["la lámpara", "lampa", "the lamp"], ["todo", "tot", "everything"]],
    },
    {
      key: "zara",
      title: "Lee: Zara",
      description: "Lee el texto y elige.",
      vocab: [["el mundo", "lumea", "the world"], ["muchos países", "multe țări", "many countries"], ["los hombres", "bărbații", "men"], ["las mujeres", "femeile", "women"], ["los niños", "copiii", "children"]],
      rows: [
        [pic("marca-tienda"), "### Zara\nZara es una marca de A Coruña, en España.\nVende ropa para mujeres, hombres y niños.\nHay tiendas en muchos países. ¡En Rumanía también!"],
        ...askRow([
          ["z1", [["¿De dónde es Zara?"]], ["de A Coruña", "de Madrid", "de Bucarest"], [1, 2, 0], "Zara es de A Coruña, en España."],
          ["z2", [["¿Qué vende?"]], ["ropa", "coches", "naranjas"], [2, 0, 1], "Vende ropa para mujeres, hombres y niños."],
          ["z3", [["¿Hay tiendas en Rumanía?"]], ["Sí.", "No."], [1, 0], "¡Sí! En Rumanía también hay tiendas."],
        ]),
      ],
    },
    {
      key: "el-ano",
      title: "¿Cuántos años tiene la marca?",
      description: "Ordena: primero, la marca con más años.",
      vocab: [["el año", "anul", "the year"], ["primero", "mai întâi", "first"]],
      rows: [
        ["Zara · 1975", "Loewe · 1846", "SEAT · 1950"].map(slate),
        ["Mango · 1984", "Chupa Chups · 1958", "El Corte Inglés · 1940"].map(slate),
        [
          sort({
            items: ["Loewe · 1846", "El Corte Inglés · 1940", "SEAT · 1950", "Chupa Chups · 1958", "Zara · 1975", "Mango · 1984"],
            explanation: "¡Muy bien! Loewe es la marca con más años.",
          }),
        ],
      ],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "Arrastra el verbo.",
      rows: [
        [box("Yo ___ con tarjeta."), box("Paula ___ zapatos en Camper.")],
        [box("Nosotros ___ ropa en Mango."), box("Paula y Martin ___ ropa de Zara.")],
        [box("SEAT ___ de Barcelona.")],
        [group([["llevan", "es", "compra", "pago", "buscamos"].map((w) => word(w))])],
        [
          drag({
            items: ["llevan", "es", "compra", "pago", "buscamos"],
            targets: [["Yo ___ con tarjeta.", "pago"], ["Paula ___ zapatos en Camper.", "compra"], ["Nosotros ___ ropa en Mango.", "buscamos"], ["Paula y Martin ___ ropa de Zara.", "llevan"], ["SEAT ___ de Barcelona.", "es"]],
            explanation: "¡Genial! Yo pago, Paula compra, nosotros buscamos, ellos llevan.",
          }),
        ],
      ],
      vocab: [["pagar", "a plăti", "to pay"], ["buscar", "a căuta", "to look for"]],
    },
    {
      key: "pregunta-respuesta",
      title: "Pregunta y respuesta",
      description: "Une la pregunta y la respuesta.",
      rows: [
        ["¿De dónde es Mercadona?", "¿Qué vende Camper?"].map((w) => btn(w, { color: "amber" })),
        ["¿Cuánto cuesta este bolso?", "¿Te gusta esta marca?"].map((w) => btn(w, { color: "amber" })),
        ["Cuesta 90 euros.", "Es de Valencia.", "Sí, me gusta mucho.", "Vende zapatos."].map((w) => word(w)),
        [
          match({
            pairs: [["¿De dónde es Mercadona?", "Es de Valencia."], ["¿Qué vende Camper?", "Vende zapatos."], ["¿Cuánto cuesta este bolso?", "Cuesta 90 euros."], ["¿Te gusta esta marca?", "Sí, me gusta mucho."]],
            explanation: "¡Perfecto! ¿De dónde? De Valencia. ¿Cuánto? 90 euros.",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe.",
      rows: [
        [["ropa-zapatos", "Camper vende ___."], ["marca-coche", "SEAT vende ___."]].map(([x, t]) => group([[pic(x)], [box(t, { id: `w-${x}` })]])),
        [["marca-tienda", "Zara vende ___."], ["marca-caramelo", "Chupa Chups vende ___."]].map(([x, t]) => group([[pic(x)], [box(t, { id: `w-${x}` })]])),
        [
          blanks({
            blanks: [["w-ropa-zapatos", "zapatos"], ["w-marca-coche", "coches"], ["w-marca-tienda", "ropa"], ["w-marca-caramelo", "caramelos"]],
            explanation: "¡Muy bien! ¿Y tú? ¿Qué marca española te gusta?",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Lee las frases.",
      rows: [
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Camper es de Mallorca", "SEAT vende zapatos", "Zara y Mango vende ropa", "Compramos en el supermercado", "Me gusta estos zapatos", "Loewe es una marca de Madrid"],
            errors: { "SEAT vende zapatos": "SEAT vende coches", "Zara y Mango vende ropa": "Zara y Mango venden ropa", "Me gusta estos zapatos": "Me gustan estos zapatos" },
            explanation: "SEAT vende coches, dos marcas venden y me gustan estos zapatos.",
          }),
        ],
        ["Camper es de Mallorca", "SEAT vende zapatos"].map(slate),
        ["Zara y Mango vende ropa", "Compramos en el supermercado"].map(slate),
        ["Me gusta estos zapatos", "Loewe es una marca de Madrid"].map(slate),
      ],
    },
  ],
};

// A1 · Unidad 5 (De compras juntos) · Lección 9: Los grados de comparación — Más alto que, tan alto como, el más alto, altísimo: comparamos.
import { img, btn, box, group, card, choice, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its comparison (it is the answer).
const ALT = {
  "comparar-altura": "Martin y Paula de pie; una línea verde sobre Martin y una línea naranja sobre Paula",
  "comparar-camarero": "Martin y un camarero de pie; una línea verde sobre los dos",
  "comparar-maletas": "Paula con una maleta roja y Martin con una maleta azul",
  "comparar-velocidad": "Un tren: 300 km/h. Una bici: 20 km/h",
  "comparar-casa-hotel": "Una casa y un hotel",
  "comparar-precio": "Un café: 2 €. Un helado: 4 €",
  "comparar-precio-igual": "Un café: 2 €. Un zumo: 2 €",
  "comparar-edad": "Paula, 31 años. Martin, 32 años",
  "comparar-edad-abuelos": "El abuelo, 90 años. La abuela, 80 años",
  "comparar-hoteles": "Hotel Luna: cinco estrellas. Hotel Mar: una estrella",
  "tres-altura": "La prima de Martin, Paula y Martin de pie",
  "tres-velocidad": "Un avión: 900 km/h. Un tren: 300 km/h. Una bici: 20 km/h",
  "tres-hoteles": "Hotel Sol: 50 €, tres estrellas. Hotel Mar: 85 €, una estrella. Hotel Luna: 200 €, cinco estrellas",
  "isimo-alto": "Un edificio entre las nubes y dos casas", "isimo-caro": "Un café: 90 €",
  "isimo-grande": "Martin al lado de una maleta roja", "isimo-pequena": "Martin con una maleta roja en la mano",
  "cosa-avion": "Un vehículo blanco y rojo en el cielo", "comida-paella": "Arroz amarillo con gambas",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, name, sentence, answers, show]) => group([[pic(name)], [sentence], show.map((i) => word(answers[i], { id: `${key}-${i}` }))])),
  list.map(([key, , , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];
// Pictures with a sentence to complete: [id, picture, sentence with ___, answer]
const gaps = (list) => list.map(([id, name, sentence]) => group([[pic(name)], [box(sentence, { id: `b-${id}` })]]));

const DRAG = [
  [["tren", "comparar-velocidad", "El tren es más rápido ___ la bici", "que"], ["zumo", "comparar-precio-igual", "El zumo es tan barato ___ el café", "como"], ["camarero", "comparar-camarero", "Martin es ___ alto como el camarero", "tan"]],
  [["helado", "comparar-precio", "El helado es ___ caro que el café", "más"], ["hoteles", "comparar-hoteles", "El Hotel Luna es ___ que el Hotel Mar", "mejor"], ["abuela", "comparar-edad-abuelos", "La abuela es ___ que el abuelo", "menor"]],
];
const WRITE = [
  [["w-altura", "comparar-altura", "Martin es ___ alto que Paula", "más"], ["w-igual", "comparar-precio-igual", "El café es tan barato ___ el zumo", "como"], ["w-casa", "comparar-casa-hotel", "La casa es más pequeña ___ el hotel", "que"]],
  [["w-edad", "comparar-edad", "Martin es ___ que Paula", "mayor"], ["w-mar", "comparar-hoteles", "El Hotel Mar es ___ que el Hotel Luna", "peor"], ["w-avion", "tres-velocidad", "El avión es ___ más rápido", "el"]],
];
const TALK = [
  "— ¿Qué hotel te gusta?", "— Me gusta el Hotel Luna. ¡Es el mejor!", "— Sí, pero es carísimo: 200 euros.",
  "— ¿Y el Hotel Sol? ¿Es más barato?", "— Sí, es el más barato: 50 euros.", "— ¡Perfecto! ¡Vamos al Hotel Sol!",
];
const SPEED = ["la bici · 20 km/h", "el coche · 120 km/h", "el tren · 300 km/h", "el avión · 900 km/h"];
const AGES = ["Chica · 6 años", "el primo · 17 años", "Paula · 31 años", "Martin · 32 años", "la madre · 60 años", "el abuelo · 90 años"];
const BANK = ["menor", "tan", "que", "mejor", "como", "más"];

export default {
  lesson: "b586d469-ee27-4aea-97f2-d9d559301d17",
  pages: [
    {
      key: "como-es",
      title: "¿Cómo es?",
      description: "",
      slide: true,
      vocab: [
        ["rápido / rápida", "rapid / rapidă", "fast"], ["lento / lenta", "lent / lentă", "slow"], ["caro / cara", "scump / scumpă", "expensive"],
        ["barato / barata", "ieftin / ieftină", "cheap"], ["la bici", "bicicleta", "the bike"],
      ],
      rows: [
        [
          group([[pic("comparar-velocidad")], ["El tren es **rápido**.\nLa bici es **lenta**."]]),
          group([[pic("comparar-precio")], ["El helado es **caro**.\nEl café es **barato**."]]),
          group([[pic("comparar-casa-hotel")], ["El hotel es **grande**.\nLa casa es **pequeña**."]]),
        ],
      ],
    },
    {
      key: "mas-menos-tan",
      title: "Más, menos, tan",
      description: "",
      slide: true,
      vocab: [
        ["comparar", "a compara", "to compare"], ["más alto que", "mai înalt decât", "taller than"],
        ["menos caro que", "mai puțin scump decât", "less expensive than"], ["tan alto como", "la fel de înalt ca", "as tall as"],
      ],
      rows: [
        [
          group([[pic("comparar-altura")], ["## más … que\nMartin es **más alto que** Paula."]]),
          group([[pic("comparar-precio")], ["## menos … que\nEl café es **menos caro que** el helado."]]),
          group([[pic("comparar-camarero")], ["## tan … como\nMartin es **tan alto como** el camarero."]]),
        ],
      ],
    },
    {
      key: "el-mas",
      title: "El más, la más",
      description: "",
      slide: true,
      vocab: [
        ["el más alto / la más alta", "cel mai înalt / cea mai înaltă", "the tallest"], ["el más rápido", "cel mai rapid", "the fastest"],
        ["la más lenta", "cea mai lentă", "the slowest"], ["la prima", "verișoara", "the cousin"],
      ],
      rows: [
        [
          group([[pic("tres-altura")], ["Martin es **el más alto**.\nLa prima es **la más baja**."]]),
          group([[pic("tres-velocidad")], ["El avión es **el más rápido**.\nLa bici es **la más lenta**."]]),
        ],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "",
      slide: true,
      vocab: [
        ["bueno / buena", "bun / bună", "good"], ["malo / mala", "rău, prost / rea, proastă", "bad"], ["mejor", "mai bun", "better"], ["peor", "mai rău, mai prost", "worse"],
        ["mayor", "mai în vârstă", "older"], ["menor", "mai tânăr", "younger"], ["la estrella", "steaua", "the star"],
      ],
      rows: [
        [
          group([[pic("comparar-hoteles")], ["### bueno → mejor\nLuna es **mejor que** Mar.", "### malo → peor\nMar es **peor que** Luna."]]),
          group([[pic("comparar-edad-abuelos")], ["### más años → mayor\nEl abuelo es **mayor que** la abuela.", "### menos años → menor\nLa abuela es **menor que** el abuelo."]]),
        ],
      ],
    },
    {
      key: "isimo",
      title: "¡Altísimo!",
      description: "Muy, muy alto = altísimo. Mira el dibujo y toca la tarjeta.",
      vocab: [
        ["altísimo", "foarte, foarte înalt", "extremely tall"], ["carísimo", "foarte, foarte scump", "extremely expensive"], ["grandísima", "foarte, foarte mare", "huge"],
        ["pequeñísima", "foarte, foarte mică", "tiny"], ["rapidísimo", "foarte, foarte rapid", "extremely fast"], ["buenísima", "foarte, foarte bună", "extremely good"], ["el edificio", "clădirea", "the building"],
      ],
      rows: [
        [flip("isimo-alto", "el edificio muy, muy alto", "¡Es altísimo!"), flip("isimo-caro", "el café muy, muy caro", "¡Es carísimo!"), flip("isimo-grande", "la maleta muy, muy grande", "¡Es grandísima!")],
        [flip("isimo-pequena", "la maleta muy, muy pequeña", "¡Es pequeñísima!"), flip("cosa-avion", "el avión muy, muy rápido", "¡Es rapidísimo!"), flip("comida-paella", "la paella muy, muy buena", "¡Es buenísima!")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la frase",
      description: "Haz clic en un dibujo y después en su frase.",
      vocab: [["azul", "albastru / albastră", "blue"]],
      rows: [
        ["comparar-camarero", "comparar-velocidad", "comparar-edad"].map(pic),
        ["comparar-maletas", "comparar-precio", "tres-altura"].map(pic),
        ["Paula es menor que Martin", "Es más caro que el café", "Martin es el más alto"].map((w) => word(w)),
        ["Es tan alto como Martin", "Es más lenta que el tren", "Es más grande que la maleta azul"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["comparar-camarero", "Es tan alto como Martin"], ["comparar-velocidad", "Es más lenta que el tren"], ["comparar-edad", "Paula es menor que Martin"],
              ["comparar-maletas", "Es más grande que la maleta azul"], ["comparar-precio", "Es más caro que el café"], ["tres-altura", "Martin es el más alto"],
            ],
            explanation: "¡Muy bien! Dos cosas: más … que, tan … como. Uno de todos: el más …",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "¿Más, menos o tan?",
      description: "Mira el dibujo y elige la palabra.",
      vocab: [["rojo / roja", "roșu / roșie", "red"]],
      rows: [
        ...askRow([
          ["q1", "comparar-velocidad", "La bici es ___ rápida que el tren.", ["menos", "más", "tan"], [1, 0, 2], "La bici: 20 km/h. El tren: 300 km/h. La bici es menos rápida."],
          ["q2", "comparar-casa-hotel", "El hotel es ___ grande que la casa.", ["más", "menos", "tan"], [2, 1, 0], "El hotel es grande y la casa es pequeña: más grande que la casa."],
          ["q3", "comparar-precio-igual", "El zumo es ___ barato como el café.", ["tan", "más", "menos"], [1, 2, 0], "El café cuesta 2 euros y el zumo cuesta 2 euros. Es igual: tan barato como el café."],
        ]),
        ...askRow([
          ["q4", "comparar-altura", "Paula es más baja ___ Martin.", ["que", "como", "tan"], [1, 0, 2], "Con «más», siempre «que»: más baja que Martin."],
          ["q5", "comparar-camarero", "El camarero es tan alto ___ Martin.", ["como", "que", "más"], [1, 2, 0], "Con «tan», siempre «como»: tan alto como Martin."],
          ["q6", "comparar-maletas", "La maleta azul es más ___ que la maleta roja.", ["pequeña", "pequeño", "grande"], [2, 1, 0], "La maleta es femenino: más pequeña."],
        ]),
      ],
    },
    {
      key: "clasifica",
      title: "¿Diferente, igual o uno de todos?",
      description: "Arrastra cada frase a su grupo.",
      vocab: [["igual", "la fel, egal", "the same, equal"], ["diferente", "diferit", "different"], ["uno de todos", "unul dintre toți", "one of all"]],
      rows: [
        [group([["### Dos: diferente"]], { id: "g-dif" }), group([["### Dos: igual"]], { id: "g-igual" }), group([["### Uno de todos"]], { id: "g-todos" })],
        ["más alto que Paula", "tan grande como la casa", "la más barata"].map((w) => word(w)),
        ["el mejor", "menos caro que el helado", "tan rápido como el tren"].map((w) => word(w)),
        ["mayor que Martin", "el más lento", "tan simpática como Paula"].map((w) => word(w)),
        [
          classify({
            categories: [
              ["g-dif", "más alto que Paula", "menos caro que el helado", "mayor que Martin"], ["g-igual", "tan grande como la casa", "tan rápido como el tren", "tan simpática como Paula"],
              ["g-todos", "la más barata", "el mejor", "el más lento"],
            ],
            explanation: "¡Genial! Con «que», dos cosas diferentes. Con «tan … como», igual. Con «el» o «la», uno de todos.",
          }),
        ],
      ],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "Mira los dibujos y arrastra las palabras.",
      rows: [
        ...DRAG.map(gaps),
        [group([BANK.map((w) => word(w))])],
        [
          drag({
            items: BANK,
            targets: DRAG.flat().map(([id, , , answer]) => [`b-${id}`, answer]),
            explanation: "¡Perfecto! más … que, tan … como, bueno → mejor, menos años → menor.",
          }),
        ],
      ],
    },
    {
      key: "tres-hoteles",
      title: "Tres hoteles",
      description: "Mira los precios y las estrellas. Responde.",
      vocab: [["el precio", "prețul", "the price"], ["la estrella", "steaua", "the star"]],
      rows: [
        [pic("tres-hoteles")],
        ...[
          ["1. ¿Qué hotel es el más caro?", ["Sol", "Mar", "*Luna"], "El Hotel Luna cuesta 200 euros: es el más caro."],
          ["2. ¿Qué hotel es el peor?", ["Sol", "*Mar", "Luna"], "El Hotel Mar tiene una estrella: es el peor."],
          ["3. ¿Qué hotel es el más pequeño?", ["*Sol", "Mar", "Luna"], "El Hotel Sol es más pequeño que Mar y Luna: es el más pequeño."],
          ["4. El Hotel Sol es más caro que el Hotel Mar.", ["Sí", "*No"], "No: Sol cuesta 50 euros y Mar cuesta 85. Sol es más barato."],
          ["5. El Hotel Sol es mejor que el Hotel Mar.", ["*Sí", "No"], "Sí: Sol tiene tres estrellas y Mar tiene una."],
        ].flatMap(([q, a, why]) => choice(q, a, why)),
      ],
    },
    {
      key: "en-orden",
      title: "En orden",
      description: "Mira los números y ordena.",
      vocab: [["primero", "mai întâi", "first"], ["el coche", "mașina", "the car"]],
      rows: [
        ["### Primero, la más lenta"],
        [2, 0, 3, 1].map((i) => word(SPEED[i])),
        [sort({ items: SPEED, explanation: "¡Muy bien! La bici es la más lenta y el avión es el más rápido." })],
        ["### Primero, la menor"],
        [3, 5, 1].map((i) => word(AGES[i])),
        [0, 4, 2].map((i) => word(AGES[i])),
        [sort({ items: AGES, explanation: "¡Genial! Chica es la menor y el abuelo es el mayor." })],
      ],
    },
    {
      key: "conversacion",
      title: "¿Qué hotel te gusta?",
      description: "Paula y Martin miran tres hoteles. Paula pregunta primero. Ordena las frases.",
      rows: [
        [pic("tres-hoteles")],
        ...[3, 1, 5, 0, 4, 2].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Perfecto! El Hotel Luna es el mejor, pero es carísimo. El Hotel Sol es el más barato." })],
      ],
    },
    {
      key: "escribe-isimo",
      title: "Escribe: ¡-ísimo!",
      description: "¿Masculino o femenino? Mira el ejemplo y escribe una palabra.",
      vocab: [["el ejemplo", "exemplul", "the example"], ["el acento", "accentul", "the accent mark"]],
      rows: [
        ["**Ejemplo:** el edificio muy, muy alto → **altísimo**"],
        gaps([["i-caro", "isimo-caro", "el café muy, muy caro →"], ["i-grande", "isimo-grande", "la maleta muy, muy grande →"]]),
        gaps([["i-rapido", "cosa-avion", "el avión muy, muy rápido →"], ["i-pequena", "isimo-pequena", "la maleta muy, muy pequeña →"]]),
        [
          blanks({
            blanks: [["b-i-caro", "carísimo"], ["b-i-grande", "grandísima"], ["b-i-rapido", "rapidísimo"], ["b-i-pequena", "pequeñísima"]],
            explanation: "¡Muy bien! Siempre con acento en la «í». El café → carísimo. La maleta → grandísima.",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe una palabra.",
      rows: [
        ...WRITE.map(gaps),
        [
          blanks({
            blanks: WRITE.flat().map(([id, , , answer]) => [`b-${id}`, answer]),
            explanation: "¡Genial! más … que, tan … como, más años → mayor, malo → peor, uno de todos → el más rápido.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira los dibujos y las frases.",
      rows: [
        [pic("comparar-camarero"), pic("comparar-casa-hotel"), pic("tres-hoteles")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: [
              "El hotel es más grande que la casa", "Martin es tan alto que el camarero", "La casa es más pequeño que el hotel",
              "El Hotel Luna es el más caro", "El Luna es más bueno que el Mar", "El Sol es más barato que el Mar",
            ],
            errors: {
              "Martin es tan alto que el camarero": "Martin es tan alto como el camarero", "La casa es más pequeño que el hotel": "La casa es más pequeña que el hotel",
              "El Luna es más bueno que el Mar": "El Luna es mejor que el Mar",
            },
            explanation: "Tan … como. La casa → pequeña. Más bueno → mejor.",
          }),
        ],
        ["El hotel es más grande que la casa", "Martin es tan alto que el camarero"].map(slate),
        ["La casa es más pequeño que el hotel", "El Hotel Luna es el más caro"].map(slate),
        ["El Luna es más bueno que el Mar", "El Sol es más barato que el Mar"].map(slate),
      ],
    },
  ],
};

// A1 · Unidad 5 (De compras juntos) · Lección 6: Diálogo en la tienda — Preguntar por diferentes productos y el precio, expresar interés/desinterés, hacer cumplidos, disculparse.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "dialogo-ayuda": "La dependienta habla con Paula: ¿Qué desea?", "dialogo-busco": "Paula habla: Busco una chaqueta.", "dialogo-mirando": "Martin habla: Solo estoy mirando.",
  "dialogo-bonita": "Paula mira la chaqueta: ¡Qué bonita!", "dialogo-bonita-q": "Paula mira la chaqueta, contenta, y habla", "dialogo-llevo": "Paula paga con tarjeta: Me la llevo.",
  "dialogo-lo-siento": "La dependienta habla: Lo siento, no hay.", "dialogo-perdon": "Martin, nervioso, choca con una mujer: ¡Perdón!", "dialogo-perdon-q": "Martin, nervioso, choca con una mujer y habla",
  "dialogo-tallas": "Tres camisetas: S, M y L", "tienda-ropa": "Paula y la dependienta en la tienda",
  "ropa-vestido": "Ropa roja con puntos blancos, de una pieza", "ropa-falda": "Ropa rosa, de la cintura a las rodillas", "ropa-zapatos": "Dos cosas marrones para los pies", "ropa-gafas-de-sol": "Una cosa roja y negra para los ojos",
  "ropa-jersey": "Ropa verde de lana", "ropa-chaqueta": "Ropa roja, abierta y corta", "ropa-calcetines": "Dos cosas de color violeta para los pies", "ropa-zapatillas": "Dos cosas blancas y azules para hacer deporte", "ropa-gorra": "Una cosa azul para la cabeza",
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
  lesson: "7a142998-545a-4c8c-a3c9-880019778d45",
  pages: [
    {
      key: "en-la-tienda",
      title: "Paula en la tienda",
      description: "",
      slide: true,
      vocab: [["la dependienta", "vânzătoarea", "the shop assistant"], ["¿Qué desea?", "Ce doriți?", "What would you like?"], ["Busco una chaqueta", "Caut o jachetă", "I'm looking for a jacket"], ["Me la llevo", "O iau (o cumpăr)", "I'll take it"]],
      rows: [
        [
          group([[pic("dialogo-ayuda")], ["### 1. Hola\nLa dependienta pregunta."]]),
          group([[pic("dialogo-busco")], ["### 2. Busco…\nPaula busca ropa."]]),
          group([[pic("dialogo-llevo")], ["### 3. ¡Sí!\nPaula compra la chaqueta."]]),
        ],
      ],
    },
    {
      key: "tres-frases",
      title: "Tres frases más",
      description: "",
      slide: true,
      vocab: [["Solo estoy mirando", "Doar mă uit", "I'm just looking"], ["Lo siento", "Îmi pare rău", "I'm sorry"], ["no hay", "nu este / nu sunt", "there isn't / aren't any"], ["¡Perdón!", "Scuze!, Pardon!", "Sorry!, Excuse me!"]],
      rows: [
        [
          group([[pic("dialogo-mirando")], ["### Hoy no compro\nMartin solo mira la ropa."]]),
          group([[pic("dialogo-lo-siento")], ["### No hay\nNo hay chaquetas pequeñas."]]),
          group([[pic("dialogo-perdon")], ["### ¡Ay!\nMartin está nervioso."]]),
        ],
      ],
    },
    {
      key: "que-bonito",
      title: "¡Qué bonito! ¡Qué bonita!",
      description: "",
      slide: true,
      vocab: [["¡Qué bonito! / ¡Qué bonita!", "Ce frumos! / Ce frumoasă!", "How nice!"], ["¡Qué bonitos! / ¡Qué bonitas!", "Ce frumoși! / Ce frumoase!", "How nice! (plural)"]],
      rows: [
        [
          group([[pic("ropa-vestido")], ["### el vestido\n¡Qué bonit**o**!"]]),
          group([[pic("ropa-falda")], ["### la falda\n¡Qué bonit**a**!"]]),
          group([[pic("ropa-zapatos")], ["### los zapatos\n¡Qué bonit**os**!"]]),
          group([[pic("ropa-gafas-de-sol")], ["### las gafas\n¡Qué bonit**as**!"]]),
        ],
      ],
    },
    {
      key: "bonito-drag",
      title: "¿Bonito, bonita, bonitos o bonitas?",
      description: "Arrastra la palabra.",
      rows: [
        [["jersey", "El jersey: ¡Qué ___!"], ["zapatillas", "Las zapatillas: ¡Qué ___!"], ["chaqueta", "La chaqueta: ¡Qué ___!"], ["calcetines", "Los calcetines: ¡Qué ___!"]].map(([x, t]) => group([[pic(`ropa-${x}`)], [box(t, { id: `b-${x}` })]])),
        [group([["bonitas", "bonito", "bonitos", "bonita"].map((w) => word(w))])],
        [
          drag({
            items: ["bonitas", "bonito", "bonitos", "bonita"],
            targets: [["b-jersey", "bonito"], ["b-zapatillas", "bonitas"], ["b-chaqueta", "bonita"], ["b-calcetines", "bonitos"]],
            explanation: "¡Muy bien! El → bonito, la → bonita, los → bonitos, las → bonitas.",
          }),
        ],
      ],
    },
    {
      key: "quien-habla",
      title: "¿Quién habla?",
      description: "Arrastra cada frase a su grupo.",
      vocab: [["el cliente / la clienta", "clientul / clienta", "the customer"], ["¿Qué talla lleva?", "Ce mărime purtați?", "What size do you wear?"], ["¿Tiene…?", "Aveți…?", "Do you have…?"]],
      rows: [
        [pic("tienda-ropa")],
        [group([["### La clienta (Paula)"]], { id: "g-cliente" }), group([["### La dependienta"]], { id: "g-dependienta" })],
        ["¿Qué desea?", "Busco una chaqueta.", "¿Qué talla lleva?", "Me la llevo."].map((w) => word(w)),
        ["¿Tiene la talla M?", "Lo siento, no hay.", "Solo estoy mirando.", "¿Paga con tarjeta?"].map((w) => word(w)),
        [
          classify({
            categories: [
              ["g-cliente", "Busco una chaqueta.", "Me la llevo.", "¿Tiene la talla M?", "Solo estoy mirando."],
              ["g-dependienta", "¿Qué desea?", "¿Qué talla lleva?", "Lo siento, no hay.", "¿Paga con tarjeta?"],
            ],
            explanation: "¡Genial! La clienta busca y paga; la dependienta pregunta.",
          }),
        ],
      ],
    },
    {
      key: "la-talla",
      title: "¿Qué talla?",
      description: "Mira las camisetas y escribe: S, M o L.",
      vocab: [["la talla", "mărimea (la haine)", "the size"], ["pequeño / pequeña", "mic / mică", "small"], ["mediano / mediana", "mediu / medie", "medium"], ["grande", "mare", "large"]],
      rows: [
        [
          pic("dialogo-tallas"),
          group([[box("La camiseta grande: la talla ___")], [box("La camiseta pequeña: la talla ___")], [box("La camiseta mediana: la talla ___")]]),
        ],
        [
          blanks({
            blanks: [["La camiseta grande: la talla ___", "L"], ["La camiseta pequeña: la talla ___", "S"], ["La camiseta mediana: la talla ___", "M"]],
            explanation: "¡Perfecto! S es pequeña, M es mediana y L es grande. ¿Y tú? ¿Qué talla llevas?",
          }),
        ],
      ],
    },
    {
      key: "te-gusta",
      title: "¿Te gusta o no?",
      description: "Arrastra cada frase a su grupo.",
      rows: [
        [
          group([[img("gusto-si", "Una cara contenta")], ["### ¡Sí!"]], { id: "g-si" }),
          group([[img("gusto-no", "Una cara que no está contenta")], ["### No, gracias"]], { id: "g-no" }),
        ],
        ["Me gusta mucho.", "Es muy caro.", "¡Qué bonito!"].map((w) => word(w)),
        ["Hoy no compro.", "¡Perfecto! Me lo llevo.", "No me gusta."].map((w) => word(w)),
        [
          classify({
            categories: [["g-si", "Me gusta mucho.", "¡Qué bonito!", "¡Perfecto! Me lo llevo."], ["g-no", "Es muy caro.", "Hoy no compro.", "No me gusta."]],
            explanation: "¡Muy bien! «¡Qué bonito!» = me gusta mucho.",
          }),
        ],
      ],
      vocab: [["caro / cara", "scump / scumpă", "expensive"], ["hoy", "azi", "today"]],
    },
    {
      key: "que-dices",
      title: "¿Qué dices?",
      description: "Mira el dibujo o lee, y elige.",
      rows: [
        ...askRow([
          ["q1", [[pic("dialogo-perdon-q")], ["Martin dice…"]], ["¡Perdón!", "¡Qué bonito!", "Me la llevo."], [1, 0, 2], "¡Ay! Martin está nervioso: ¡Perdón!"],
          ["q2", [[pic("dialogo-bonita-q")], ["Paula dice…"]], ["¡Qué bonita!", "¡Perdón!", "¡Qué bonito!"], [2, 1, 0], "Es la chaqueta: ¡Qué bonita!"],
        ]),
        ...askRow([
          ["q3", [["### — ¿Qué desea?\nHoy no compras."]], ["Solo estoy mirando, gracias.", "Me lo llevo.", "La talla M."], [1, 2, 0], "Hoy no compras: solo estás mirando."],
          ["q4", [["### — ¿Tiene la talla L?\nSolo hay S y M."]], ["Lo siento, no hay.", "Sí, aquí está.", "¡Qué bonito!"], [2, 0, 1], "No hay talla L: Lo siento, no hay."],
        ]),
      ],
    },
    {
      key: "me-lo-llevo",
      title: "Me lo llevo, me la llevo",
      description: "Une el dibujo y la frase.",
      vocab: [["Me lo llevo", "Îl iau (el vestido)", "I'll take it (el vestido)"], ["Me la llevo", "O iau (la gorra)", "I'll take it (la gorra)"], ["Me los llevo", "Îi iau (los zapatos)", "I'll take them (los zapatos)"], ["Me las llevo", "Îi / le iau (las zapatillas)", "I'll take them (las zapatillas)"]],
      rows: [
        ["el → me **lo** llevo", "la → me **la** llevo", "los → me **los** llevo", "las → me **las** llevo"],
        ["zapatos", "gorra", "zapatillas", "vestido"].map((x) => pic(`ropa-${x}`)),
        ["Me la llevo.", "Me lo llevo.", "Me los llevo.", "Me las llevo."].map((w) => word(w)),
        [
          match({
            pairs: [["ropa-zapatos", "Me los llevo."], ["ropa-gorra", "Me la llevo."], ["ropa-zapatillas", "Me las llevo."], ["ropa-vestido", "Me lo llevo."]],
            explanation: "¡Genial! Los zapatos → me los llevo. Las zapatillas → me las llevo.",
          }),
        ],
      ],
    },
    {
      key: "el-dialogo",
      title: "El diálogo de Paula",
      description: "Ordena la conversación.",
      vocab: [["Aquí está", "Iată, poftiți", "Here it is"]],
      rows: [
        ["— La talla M."].map(slate),
        ["— Perfecto. Me la llevo."].map(slate),
        ["— Buenos días. ¿Qué desea?"].map(slate),
        ["— ¡Qué bonita! ¿Cuánto cuesta?"].map(slate),
        ["— ¿Qué talla lleva?"].map(slate),
        ["— Cuesta 60 euros."].map(slate),
        ["— Hola. Busco una chaqueta."].map(slate),
        ["— Talla M… ¡Aquí está!"].map(slate),
        [
          sort({
            items: ["— Buenos días. ¿Qué desea?", "— Hola. Busco una chaqueta.", "— ¿Qué talla lleva?", "— La talla M.", "— Talla M… ¡Aquí está!", "— ¡Qué bonita! ¿Cuánto cuesta?", "— Cuesta 60 euros.", "— Perfecto. Me la llevo."],
            explanation: "¡Muy bien! Primero busca, después pregunta el precio y al final: me la llevo.",
          }),
        ],
      ],
    },
    {
      key: "pregunta-respuesta",
      title: "Pregunta y respuesta",
      description: "Une la pregunta y la respuesta.",
      rows: [
        ["¿Qué desea?", "¿Qué talla lleva?", "¿Cómo paga?"].map((w) => btn(w, { color: "amber" })),
        ["¿Cuánto cuesta la falda?", "¿Dónde está el probador?"].map((w) => btn(w, { color: "amber" })),
        ["La M.", "Está allí.", "Busco una camisa."].map((w) => word(w)),
        ["Con tarjeta.", "Cuesta 30 euros."].map((w) => word(w)),
        [
          match({
            pairs: [["¿Qué desea?", "Busco una camisa."], ["¿Qué talla lleva?", "La M."], ["¿Cómo paga?", "Con tarjeta."], ["¿Cuánto cuesta la falda?", "Cuesta 30 euros."], ["¿Dónde está el probador?", "Está allí."]],
            explanation: "¡Perfecto! ¿Cuánto? 30 euros. ¿Dónde? Allí. ¿Cómo? Con tarjeta.",
          }),
        ],
      ],
      vocab: [["el probador", "cabina de probă", "the fitting room"], ["allí", "acolo", "over there"]],
    },
    {
      key: "completa",
      title: "Martin compra zapatos",
      description: "Escribe la palabra que falta.",
      rows: [
        [
          pic("ropa-zapatos"),
          group([
            [box("— Buenos días. ¿Qué ___?", { id: "d1" })], [box("— Busco zapatos. ¿Cuánto ___ estos?", { id: "d2" })], [box("— 45 euros. ¿Qué número ___ usted?", { id: "d3" })],
            [box("— El 43. ¡Qué ___ son!", { id: "d4" })], [box("— Me los ___. ¡Gracias!", { id: "d5" })],
          ]),
        ],
        ["Palabras: **bonitos · cuestan · desea · lleva · llevo**"],
        [
          blanks({
            blanks: [["d1", "desea"], ["d2", "cuestan"], ["d3", "lleva"], ["d4", "bonitos"], ["d5", "llevo"]],
            explanation: "¡Genial! La ropa tiene talla; los zapatos tienen número.",
          }),
        ],
      ],
      vocab: [["el número (de zapatos)", "numărul (la pantofi)", "the shoe size"], ["usted", "dumneavoastră", "you (formal)"]],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Lee las frases.",
      rows: [
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Hola, busco una camisa", "¿Cuánto cuesta estos zapatos?", "Solo estoy mirando, gracias", "¡Qué bonito chaqueta!", "¿La falda? Me lo llevo", "Lo siento, no hay"],
            errors: { "¿Cuánto cuesta estos zapatos?": "¿Cuánto cuestan estos zapatos?", "¡Qué bonito chaqueta!": "¡Qué bonita chaqueta!", "¿La falda? Me lo llevo": "¿La falda? Me la llevo" },
            explanation: "Los zapatos cuestan, qué bonita chaqueta y la falda: me la llevo.",
          }),
        ],
        ["Hola, busco una camisa", "¿Cuánto cuesta estos zapatos?"].map(slate),
        ["Solo estoy mirando, gracias", "¡Qué bonito chaqueta!"].map(slate),
        ["¿La falda? Me lo llevo", "Lo siento, no hay"].map(slate),
      ],
    },
  ],
};

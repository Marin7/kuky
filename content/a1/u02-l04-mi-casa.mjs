// A1 · Unidad 2 (Mi casa es tu casa) · Lección 4: Mi casa — Las habitaciones y los muebles de la casa: ¿dónde está?
import { img, btn, box, group, card, choice, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its word.
const ALT = {
  "casa-salon": "Un sofá, una televisión y una lámpara", "casa-cocina": "Una nevera y un horno", "casa-dormitorio": "Una cama y un armario",
  "casa-bano": "Una ducha y un espejo", "casa-terraza": "Una mesa y una silla al sol, con vistas a la ciudad", "casa-jardin": "Un árbol y flores",
  "mueble-sofa": "Un mueble rojo y largo", "mueble-television": "Una pantalla grande", "mueble-mesa": "Un mueble de madera con cuatro patas", "mueble-silla": "Un mueble de madera para una persona",
  "mueble-cama": "Un mueble para dormir", "mueble-armario": "Un mueble grande para la ropa", "mueble-lampara": "Un objeto con luz", "mueble-nevera": "Un aparato para la comida fría",
  "mueble-horno": "Un aparato para cocinar", "mueble-ducha": "Agua para lavarse", "mueble-espejo": "Un óvalo de cristal con marco amarillo", "mueble-ventana": "Un cristal con vistas al campo",
  "muebles-sillas": "Unas sillas", "muebles-camas": "Unas camas", "muebles-lamparas": "Unas lámparas", "muebles-ventanas": "Unas ventanas", "muebles-mesas": "Unas mesas", "muebles-espejos": "Unos espejos",
};
const pic = (name) => img(name, ALT[name]);
const word = (w) => btn(w, { color: "blue" });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const room = (name, w) => group([[pic(name)], [`### ${w}`]]);
const flip = (name, w) => card({ img: name, alt: ALT[name] }, w, { color: "blue" });

// Where is Chica? One framed picture with its three answers.
const chicaIn = {
  bano: ["En la cocina", "*En el baño", "En el salón"], jardin: ["*En el jardín", "En la terraza", "En el dormitorio"], cocina: ["En el salón", "En el baño", "*En la cocina"],
  dormitorio: ["En la terraza", "*En el dormitorio", "En el baño"], salon: ["*En el salón", "En la cocina", "En el jardín"], terraza: ["En el jardín", "En el dormitorio", "*En la terraza"],
};
const WHY = {
  bano: "Mira la ducha: Chica está en el baño.", jardin: "Mira las flores: Chica está en el jardín.", cocina: "Mira la nevera: Chica está en la cocina.",
  dormitorio: "Mira la cama: Chica está en el dormitorio.", salon: "Mira el sofá: Chica está en el salón.", terraza: "Mira la mesa y el sol: Chica está en la terraza.",
};
const chicaRows = (rooms) => [
  rooms.map((r) => group([
    [img(`chica-${r}`, `Chica, la gata. ${ALT[`casa-${r}`]}`)],
    ...chicaIn[r].map((a, i) => [btn(a.replace("*", ""), { color: "blue", id: `c-${r}-${i}` })]),
  ])),
  rooms.map((r) => question({ answers: chicaIn[r].map((_, i) => `c-${r}-${i}`), correct: `c-${r}-${chicaIn[r].findIndex((a) => a.startsWith("*"))}`, explanation: WHY[r] })),
];

export default {
  lesson: "217dc48a-c911-49f4-b2c6-b94212c83e9b",
  pages: [
    {
      key: "mi-casa",
      title: "Mi casa",
      description: "",
      slide: true,
      vocab: [
        ["la casa", "casa", "house, home"], ["el salón", "sufrageria / livingul", "living room"], ["la cocina", "bucătăria", "kitchen"], ["el dormitorio", "dormitorul", "bedroom"],
        ["el baño", "baia", "bathroom"], ["la terraza", "terasa", "terrace"], ["el jardín", "grădina", "garden"],
      ],
      rows: [
        [room("casa-salon", "el salón"), room("casa-cocina", "la cocina"), room("casa-dormitorio", "el dormitorio")],
        [room("casa-bano", "el baño"), room("casa-terraza", "la terraza"), room("casa-jardin", "el jardín")],
      ],
    },
    {
      key: "muebles",
      title: "Las cosas de la casa",
      description: "Haz clic en los dibujos para ver las palabras.",
      vocab: [
        ["el sofá", "canapeaua", "sofa"], ["la televisión", "televizorul", "television"], ["la lámpara", "lampa", "lamp"], ["la mesa", "masa", "table"], ["la silla", "scaunul", "chair"],
        ["la ventana", "fereastra", "window"], ["la cama", "patul", "bed"], ["el armario", "dulapul", "wardrobe"], ["la nevera", "frigiderul", "fridge"], ["el horno", "cuptorul", "oven"],
        ["la ducha", "dușul", "shower"], ["el espejo", "oglinda", "mirror"],
      ],
      rows: [
        [flip("mueble-sofa", "el sofá"), flip("mueble-television", "la televisión"), flip("mueble-lampara", "la lámpara"), flip("mueble-ventana", "la ventana")],
        [flip("mueble-mesa", "la mesa"), flip("mueble-silla", "la silla"), flip("mueble-nevera", "la nevera"), flip("mueble-horno", "el horno")],
        [flip("mueble-cama", "la cama"), flip("mueble-armario", "el armario"), flip("mueble-ducha", "la ducha"), flip("mueble-espejo", "el espejo")],
      ],
    },
    {
      key: "une-muebles",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        [pic("mueble-silla"), pic("mueble-nevera"), pic("mueble-espejo"), pic("mueble-cama")],
        [pic("mueble-horno"), pic("mueble-ventana"), pic("mueble-armario"), pic("mueble-mesa")],
        [word("el armario"), word("la mesa"), word("la silla"), word("el horno")],
        [word("la cama"), word("el espejo"), word("la ventana"), word("la nevera")],
        [
          match({
            pairs: [
              ["mueble-silla", "la silla"], ["mueble-nevera", "la nevera"], ["mueble-espejo", "el espejo"], ["mueble-cama", "la cama"],
              ["mueble-horno", "el horno"], ["mueble-ventana", "la ventana"], ["mueble-armario", "el armario"], ["mueble-mesa", "la mesa"],
            ],
            explanation: "¡Genial! Ya conoces las cosas de la casa.",
          }),
        ],
      ],
    },
    {
      key: "el-plano",
      title: "¿Qué habitación es?",
      description: "Mira los números y arrastra las palabras.",
      rows: [
        [
          img("casa-plano-numeros", "Una casa con seis espacios y los números del 1 al 6"),
          group([
            [box("1", { id: "h-1" }), box("2", { id: "h-2" })],
            [box("3", { id: "h-3" }), box("4", { id: "h-4" })],
            [box("5", { id: "h-5" }), box("6", { id: "h-6" })],
          ]),
        ],
        [group([[word("la cocina"), word("el jardín"), word("el dormitorio")], [word("la terraza"), word("el salón"), word("el baño")]])],
        [
          drag({
            items: ["la cocina", "el jardín", "el dormitorio", "la terraza", "el salón", "el baño"],
            targets: [["h-1", "el dormitorio"], ["h-2", "el baño"], ["h-3", "la terraza"], ["h-4", "el salón"], ["h-5", "la cocina"], ["h-6", "el jardín"]],
            explanation: "¡Muy bien! En el dormitorio está la cama y en el salón está el sofá.",
          }),
        ],
      ],
    },
    {
      key: "donde-esta-chica",
      title: "¿Dónde está Chica?",
      description: "Mira el dibujo y elige la respuesta.",
      vocab: [["¿Dónde está…?", "Unde este…?", "Where is…?"], ["Está en el salón", "Este în sufragerie", "It is in the living room"]],
      rows: [...chicaRows(["bano", "jardin", "cocina"]), ...chicaRows(["dormitorio", "salon", "terraza"])],
    },
    {
      key: "el-o-la",
      title: "¿El o la?",
      description: "Arrastra las palabras a su grupo.",
      rows: [
        [group([["### El"]], { id: "a-el" }), group([["### La"]], { id: "a-la" })],
        [word("sofá"), word("cocina"), word("jardín"), word("televisión"), word("espejo")],
        [word("terraza"), word("salón"), word("ducha"), word("baño"), word("lámpara")],
        [
          classify({
            prompt: "¿El o la?",
            categories: [["a-el", "sofá", "jardín", "espejo", "salón", "baño"], ["a-la", "cocina", "televisión", "terraza", "ducha", "lámpara"]],
            explanation: "¡Perfecto! Atención: el sofá es masculino y la televisión es femenina.",
          }),
        ],
      ],
    },
    {
      key: "en-que-habitacion",
      title: "¿Dónde está normalmente?",
      description: "Pon cada cosa en su habitación.",
      vocab: [["normalmente", "de obicei", "normally"]],
      rows: [
        [
          group([["### El salón"]], { id: "r-salon" }), group([["### La cocina"]], { id: "r-cocina" }),
          group([["### El dormitorio"]], { id: "r-dormitorio" }), group([["### El baño"]], { id: "r-bano" }),
        ],
        [pic("mueble-nevera"), pic("mueble-cama"), pic("mueble-sofa"), pic("mueble-ducha")],
        [pic("mueble-espejo"), pic("mueble-television"), pic("mueble-armario"), pic("mueble-horno")],
        [
          classify({
            prompt: "¿En qué habitación está?",
            categories: [
              ["r-salon", "mueble-sofa", "mueble-television"], ["r-cocina", "mueble-nevera", "mueble-horno"],
              ["r-dormitorio", "mueble-cama", "mueble-armario"], ["r-bano", "mueble-ducha", "mueble-espejo"],
            ],
            explanation: "¡Muy bien! La nevera y el horno están en la cocina; la cama y el armario, en el dormitorio.",
          }),
        ],
      ],
    },
    {
      key: "cuantos-hay",
      title: "¿Cuántos hay?",
      description: "Cuenta y escribe el número con letras: dos, tres…",
      vocab: [["hay", "este / sunt (există)", "there is / there are"]],
      rows: [
        ...[
          [["sillas", "sillas"], ["camas", "camas"], ["espejos", "espejos"]],
          [["ventanas", "ventanas"], ["lamparas", "lámparas"], ["mesas", "mesas"]],
        ].map((row) => row.map(([x, w]) => group([[pic(`muebles-${x}`)], [box(`Hay ___ ${w}`, { id: `n-${x}` })]]))),
        [
          blanks({
            blanks: [["n-sillas", "cuatro"], ["n-camas", "dos"], ["n-espejos", "siete"], ["n-ventanas", "cinco"], ["n-lamparas", "tres"], ["n-mesas", "tres"]],
            explanation: "¡Genial! Con dos, tres, cuatro… usamos el plural: la silla → cuatro sillas.",
          }),
        ],
      ],
    },
    {
      key: "la-casa-loca",
      title: "¡La casa loca!",
      description: "En esta casa las cosas no están en su lugar. Mira y elige.",
      vocab: [["loco / loca", "nebun / nebună", "crazy"], ["en su lugar", "la locul lor", "in their place"]],
      rows: [
        [img("casa-loca", "Una casa con las cosas en habitaciones diferentes: el horno en el dormitorio, el sofá en el baño")],
        ...choice("1. ¿Dónde está la nevera?", ["En la cocina", "*En el jardín", "En el salón"], "¡Qué frío! La nevera está en el jardín."),
        ...choice("2. ¿Dónde está la cama?", ["*En la terraza", "En el dormitorio", "En el baño"], "La cama está en la terraza. ¡Buenas noches!"),
        ...choice("3. ¿Qué hay en el baño?", ["La ducha", "El armario", "*El sofá"], "En esta casa, el sofá está en el baño."),
        ...choice("4. ¿Qué hay en el salón?", ["El sofá", "*La ducha", "El horno"], "En esta casa, la ducha está en el salón."),
      ],
    },
    {
      key: "conversacion",
      title: "Una conversación",
      description: "Martin pregunta y Paula responde. Ordena las frases.",
      vocab: [["tu casa", "casa ta", "your house"], ["Es pequeña", "Este mică", "It is small"]],
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), img("paula", "Paula, la profesora, sonríe"), img("chica-terraza", "Chica, la gata, al sol")],
        ...["— ¡Hola, Paula! ¿Dónde vives?", "— Vivo en Bucarest.", "— ¿Tu casa es grande?", "— No, es pequeña, pero la terraza es grande.", "— ¿Y dónde está Chica?", "— ¡Está en la terraza!"].map((s) => [s]),
        [
          sort({
            items: ["— ¡Hola, Paula! ¿Dónde vives?", "— Vivo en Bucarest.", "— ¿Tu casa es grande?", "— No, es pequeña, pero la terraza es grande.", "— ¿Y dónde está Chica?", "— ¡Está en la terraza!"],
            explanation: "¡Muy bien! «¿Dónde está…?» → «Está en…».",
          }),
        ],
      ],
    },
    {
      key: "escribe-palabra",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe las dos palabras: la casa, el jardín…",
      rows: [
        ...[["mueble-cama", "mueble-sofa", "mueble-mesa", "casa-cocina"], ["mueble-ducha", "mueble-armario", "mueble-ventana", "casa-bano"]]
          .map((row) => row.map((x) => group([[pic(x)], [box("___", { id: `e-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["e-mueble-cama", "la cama"], ["e-mueble-sofa", "el sofá"], ["e-mueble-mesa", "la mesa"], ["e-casa-cocina", "la cocina"],
              ["e-mueble-ducha", "la ducha"], ["e-mueble-armario", "el armario"], ["e-mueble-ventana", "la ventana"], ["e-casa-bano", "el baño"],
            ],
            explanation: "¡Perfecto! «Sofá» lleva tilde en la a y «baño» se escribe con ñ.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira la casa y lee las frases.",
      rows: [
        [img("casa-plano", "Una casa: arriba, el dormitorio, el baño y la terraza; abajo, el salón, la cocina y el jardín")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["La cama está en el dormitorio", "La nevera está en el baño", "El sofá está en el salón", "La ducha está en la terraza", "El armario está en el jardín", "El horno está en la cocina"],
            errors: { "La nevera está en el baño": "La nevera está en la cocina", "La ducha está en la terraza": "La ducha está en el baño", "El armario está en el jardín": "El armario está en el dormitorio" },
            explanation: "La nevera está en la cocina, la ducha en el baño y el armario en el dormitorio.",
          }),
        ],
        ["La cama está en el dormitorio", "La nevera está en el baño"].map(slate),
        ["El sofá está en el salón", "La ducha está en la terraza"].map(slate),
        ["El armario está en el jardín", "El horno está en la cocina"].map(slate),
      ],
    },
  ],
};

// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 4: El verbo (presente indicativo) — Yo hablo, tú comes, ella vive: los verbos en -ar, -er, -ir.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its word (it is the answer).
const ALT = {
  "verbo-viajar": "Una mujer con una maleta; en el cielo, un avión", "verbo-leer": "Una mujer con un libro",
  "verbo-hablar": "Paula y Martin: «¡Hola!», «¿Qué tal?»", "verbo-comer": "Martin con una paella", "verbo-beber": "Una mujer con agua",
  "verbo-escribir": "Paula con una postal", "verbo-abrir": "Un hombre y una puerta; fuera hay sol", "pregunta-vives": "Una calle de Bucarest con una marca roja de mapa sobre una casa",
  "ocio-guitarra": "Martin con un instrumento de madera", "ocio-amigos": "Paula, Martin y un chico en una mesa con tres zumos",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin",
  "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-vosotros-q": "Paula habla con Martin y una amiga. La luz está en los dos",
  "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos", "persona-ellas-q": "Martin habla con Chica. La luz está en Paula y una amiga, lejos",
  "tren-charla": "Paula y una mujer en el tren", "viaje-valencia": "Martin con una paella, Paula con agua y un camarero",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: name, alt: ALT[name], label: "¿Qué verbo es?" }, back, { color: "blue" });
const who = (key, pronoun) => img(`persona-${key}`, `${ALT[`persona-${key}-q`]}: «${pronoun}»`);

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const TALK = [
  "— ¡Hola! ¿Hablas español?", "— Sí, hablo español. Soy de México.", "— ¡Qué bien! ¿Y vives en México?",
  "— No, vivo en Madrid. ¿Y tú? ¿Dónde vives?", "— Vivo en Bucarest, pero viajo mucho.", "— ¡Buen viaje!",
];
const ENDINGS = ["-amos", "-o", "-an", "-as", "-áis", "-a"];

export default {
  lesson: "8bd56081-3ccb-44cd-a1bb-fa8406e80cb0",
  pages: [
    {
      key: "el-verbo",
      title: "El verbo",
      description: "",
      slide: true,
      vocab: [["el verbo", "verbul", "the verb"], ["viajar", "a călători", "to travel"], ["comer", "a mânca", "to eat"], ["escribir", "a scrie", "to write"]],
      rows: [
        [
          group([[pic("verbo-viajar")], ["### viajar\nverbos en **-ar**"]]),
          group([[pic("verbo-comer")], ["### comer\nverbos en **-er**"]]),
          group([[pic("verbo-escribir")], ["### escribir\nverbos en **-ir**"]]),
        ],
      ],
    },
    {
      key: "verbos-nuevos",
      title: "Verbos nuevos",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["hablar", "a vorbi", "to speak, to talk"], ["comer", "a mânca", "to eat"], ["beber", "a bea", "to drink"], ["vivir", "a trăi, a locui", "to live"],
        ["escribir", "a scrie", "to write"], ["abrir", "a deschide", "to open"], ["la postal", "cartea poștală", "the postcard"], ["el agua", "apa", "the water"],
      ],
      rows: [
        [flip("verbo-hablar", "hablar"), flip("verbo-comer", "comer"), flip("verbo-beber", "beber")],
        [flip("pregunta-vives", "vivir"), flip("verbo-escribir", "escribir"), flip("verbo-abrir", "abrir")],
      ],
    },
    {
      key: "ar-er-ir",
      title: "¿-ar, -er o -ir?",
      description: "Mira el final y arrastra cada verbo a su grupo.",
      rows: [
        [group([["### -ar"]], { id: "g-ar" }), group([["### -er"]], { id: "g-er" }), group([["### -ir"]], { id: "g-ir" })],
        ["beber", "trabajar", "vivir", "hablar", "leer"].map((w) => word(w)),
        ["escribir", "nadar", "comer", "abrir", "viajar"].map((w) => word(w)),
        [
          classify({
            categories: [["g-ar", "trabajar", "hablar", "nadar", "viajar"], ["g-er", "beber", "leer", "comer"], ["g-ir", "vivir", "escribir", "abrir"]],
            explanation: "¡Muy bien! El final del verbo es -ar, -er o -ir.",
          }),
        ],
      ],
    },
    {
      key: "quien",
      title: "¿Quién?",
      description: "Mira la luz amarilla: ¿de quién habla?",
      vocab: [
        ["yo", "eu", "I"], ["tú", "tu", "you"], ["él", "el", "he"], ["ella", "ea", "she"],
        ["nosotros / nosotras", "noi", "we"], ["vosotros / vosotras", "voi", "you (plural)"], ["ellos", "ei", "they"], ["ellas", "ele", "they (women)"], ["la luz", "lumina", "the light"],
      ],
      rows: [
        [who("yo", "yo"), who("tu", "tú"), who("el", "él"), who("ella", "ella")],
        [who("nosotros", "nosotros"), who("vosotros", "vosotros"), who("ellos", "ellos"), who("ellas", "ellas")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["persona-ella-q", "persona-nosotros-q", "persona-tu-q", "persona-ellos-q"].map(pic),
        ["persona-vosotros-q", "persona-yo-q", "persona-ellas-q", "persona-el-q"].map(pic),
        ["yo", "ellas", "él", "vosotros"].map((w) => word(w)),
        ["ellos", "tú", "nosotros", "ella"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["persona-ella-q", "ella"], ["persona-nosotros-q", "nosotros"], ["persona-tu-q", "tú"], ["persona-ellos-q", "ellos"],
              ["persona-vosotros-q", "vosotros"], ["persona-yo-q", "yo"], ["persona-ellas-q", "ellas"], ["persona-el-q", "él"],
            ],
            explanation: "¡Genial! Hablo con Martin: «tú». Hablo de Martin: «él».",
          }),
        ],
      ],
    },
    {
      key: "que-palabra-es",
      title: "Paula y yo = …",
      description: "Arrastra la palabra a su lugar.",
      rows: [
        [box("Martin = …", { id: "s-el" }), box("Paula = …", { id: "s-ella" }), box("Paula y yo = …", { id: "s-nosotros" })],
        [box("Martin y tú = …", { id: "s-vosotros" }), box("Paula y Martin = …", { id: "s-ellos" }), box("Paula y mi madre = …", { id: "s-ellas" })],
        [group([["ellos", "nosotros", "él", "ellas", "vosotros", "ella"].map((w) => word(w))])],
        [
          drag({
            items: ["ellos", "nosotros", "él", "ellas", "vosotros", "ella"],
            targets: [["s-el", "él"], ["s-ella", "ella"], ["s-nosotros", "nosotros"], ["s-vosotros", "vosotros"], ["s-ellos", "ellos"], ["s-ellas", "ellas"]],
            explanation: "¡Perfecto! Con «yo», siempre nosotros. Con «tú», vosotros.",
          }),
        ],
      ],
    },
    {
      key: "verbos-en-ar",
      title: "Verbos en -ar: hablar",
      description: "",
      slide: true,
      vocab: [["Hablo español", "Vorbesc spaniolă", "I speak Spanish"]],
      rows: [
        [
          group([[pic("verbo-hablar")], ["**Hablo** español. = **Yo hablo** español."]]),
          group([["## hablar"], ["yo habl**o**\ntú habl**as**\nél, ella habl**a**", "nosotros habl**amos**\nvosotros habl**áis**\nellos, ellas habl**an**"]]),
        ],
      ],
    },
    {
      key: "el-final",
      title: "El final del verbo",
      description: "Arrastra el final a su lugar.",
      vocab: [["el final", "terminația, sfârșitul", "the ending"]],
      rows: [
        [pic("verbo-viajar")],
        [box("yo viaj…", { id: "e-yo" }), box("tú viaj…", { id: "e-tu" }), box("ella viaj…", { id: "e-ella" })],
        [box("nosotros viaj…", { id: "e-nos" }), box("vosotros viaj…", { id: "e-vos" }), box("ellos viaj…", { id: "e-ellos" })],
        [group([ENDINGS.map((w) => word(w))])],
        [
          drag({
            items: ENDINGS,
            targets: [["e-yo", "-o"], ["e-tu", "-as"], ["e-ella", "-a"], ["e-nos", "-amos"], ["e-vos", "-áis"], ["e-ellos", "-an"]],
            explanation: "¡Muy bien! Viajo, viajas, viaja, viajamos, viajáis, viajan.",
          }),
        ],
      ],
    },
    {
      key: "verbos-en-er-ir",
      title: "Verbos en -er y en -ir",
      description: "",
      slide: true,
      vocab: [["igual", "la fel", "the same"], ["diferente", "diferit", "different"]],
      rows: [
        [
          group([["## comer"], ["yo com**o**\ntú com**es**\nél, ella com**e**", "nosotros com**emos**\nvosotros com**éis**\nellos, ellas com**en**"]]),
          group([["## vivir"], ["yo viv**o**\ntú viv**es**\nél, ella viv**e**", "nosotros viv**imos**\nvosotros viv**ís**\nellos, ellas viv**en**"]]),
        ],
        ["Diferente: com**emos**, com**éis** / viv**imos**, viv**ís**. Los otros, igual."],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "¿Qué verbo es correcto?",
      vocab: [["la paella", "paella", "paella"], ["la puerta", "ușa", "the door"], ["correcto", "corect", "correct"], ["el zumo", "sucul", "the juice"]],
      rows: [
        ...askRow([
          ["q1", [[pic("verbo-comer")], ["Martin ___ paella."]], ["come", "como", "comes"], [1, 0, 2], "Martin = él: él come."],
          ["q2", [[pic("verbo-abrir")], ["El hombre ___ la puerta."]], ["abre", "abren", "abro"], [2, 1, 0], "El hombre = él: él abre."],
          ["q3", [[pic("verbo-escribir")], ["— Yo ___ postales."]], ["escribo", "escribe", "escribes"], [0, 2, 1], "Con «yo», el final es -o: escribo."],
        ]),
        ...askRow([
          ["q4", [[pic("pregunta-vives")], ["Chica y yo ___ en Bucarest."]], ["vivimos", "vivemos", "viven"], [1, 2, 0], "Chica y yo = nosotros. Vivir: vivimos."],
          ["q5", [[pic("ocio-amigos")], ["Ellos ___ zumo."]], ["beben", "bebe", "bebemos"], [0, 1, 2], "Son tres personas: ellos beben."],
          ["q6", [[pic("verbo-leer")], ["— ¿Tú ___ mucho?"]], ["lees", "leo", "lee"], [2, 0, 1], "Con «tú», el final tiene -s: lees."],
        ]),
      ],
    },
    {
      key: "quien-habla",
      title: "¿Yo, nosotros o ellos?",
      description: "Mira el final del verbo y arrastra cada palabra a su grupo.",
      rows: [
        [
          group([["### yo"], [pic("persona-yo-q")]], { id: "g-yo" }),
          group([["### nosotros"], [pic("persona-nosotros-q")]], { id: "g-nos" }),
          group([["### ellos"], [pic("persona-ellos-q")]], { id: "g-ellos" }),
        ],
        ["comemos", "viajo", "leen"].map((w) => word(w)),
        ["bebo", "trabajan", "vivimos"].map((w) => word(w)),
        ["abren", "hablamos", "escribo"].map((w) => word(w)),
        [
          classify({
            categories: [["g-yo", "viajo", "bebo", "escribo"], ["g-nos", "comemos", "vivimos", "hablamos"], ["g-ellos", "leen", "trabajan", "abren"]],
            explanation: "¡Genial! -o es yo, -mos es nosotros y -n es ellos.",
          }),
        ],
      ],
    },
    {
      key: "en-el-tren",
      title: "En el tren",
      description: "Paula habla con una mujer. Ordena las frases.",
      vocab: [["¿Y tú?", "Și tu?", "And you?"], ["¡Buen viaje!", "Drum bun!", "Have a good trip!"], ["mucho", "mult", "a lot"]],
      rows: [
        [pic("tren-charla")],
        ...[3, 0, 5, 2, 4, 1].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! ¿Hablas? → Hablo. ¿Vives? → Vivo." })],
      ],
    },
    {
      key: "en-valencia",
      title: "Paula y Martin en Valencia",
      description: "Lee y elige.",
      vocab: [["el camarero", "chelnerul", "the waiter"], ["la postal", "cartea poștală", "the postcard"], ["¿Quién?", "Cine?", "Who?"], ["los dos", "amândoi", "both"]],
      rows: [
        [
          pic("viaje-valencia"),
          group([["Paula y Martin **viajan** en tren a Valencia.\nMartin **come** paella y Paula **bebe** agua.\nPaula **habla** español con el camarero.\nPor la tarde, los dos **escriben** postales."]]),
        ],
        ...askRow([
          ["r1", [["### ¿Quién come paella?"]], ["Martin", "Paula", "el camarero"], [1, 0, 2], "Martin come paella."],
          ["r2", [["### ¿Quién habla con el camarero?"]], ["Paula", "Martin", "Chica"], [2, 1, 0], "Paula habla español con el camarero."],
        ]),
        ...askRow([
          ["r3", [["### ¿Qué bebe Paula?"]], ["agua", "café", "zumo"], [1, 2, 0], "Paula bebe agua."],
          ["r4", [["### ¿Qué escriben Paula y Martin?"]], ["postales", "libros", "números"], [0, 1, 2], "Los dos escriben postales por la tarde."],
        ]),
      ],
    },
    {
      key: "escribe",
      title: "Escribe el verbo",
      description: "Mira el dibujo y escribe el verbo.",
      vocab: [["el zumo", "sucul", "the juice"]],
      rows: [
        ...[
          [["verbo-hablar", "Nosotros ___ español. (hablar)"], ["verbo-comer", "Yo ___ paella. (comer)"], ["verbo-leer", "Ella ___ en casa. (leer)"], ["verbo-viajar", "¿Tú ___ mucho? (viajar)"]],
          [["ocio-amigos", "Ellos ___ zumo. (beber)"], ["verbo-abrir", "Él ___ la puerta. (abrir)"], ["verbo-escribir", "Yo ___ postales. (escribir)"], ["ocio-guitarra", "Martin ___ la guitarra. (tocar)"]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-verbo-hablar", "hablamos"], ["w-verbo-comer", "como"], ["w-verbo-leer", "lee"], ["w-verbo-viajar", "viajas"],
              ["w-ocio-amigos", "beben"], ["w-verbo-abrir", "abre"], ["w-verbo-escribir", "escribo"], ["w-ocio-guitarra", "toca"],
            ],
            explanation: "¡Perfecto! Primero mira quién es; después, el final del verbo.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira quién es y mira el verbo.",
      rows: [
        [pic("verbo-hablar"), pic("verbo-comer"), pic("verbo-escribir")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Yo hablo español", "Tú come paella", "Nosotros viven en Bucarest", "Ella lee mucho", "Ellos escribe postales", "Vosotros viajáis en tren"],
            errors: { "Tú come paella": "Tú comes paella", "Nosotros viven en Bucarest": "Nosotros vivimos en Bucarest", "Ellos escribe postales": "Ellos escriben postales" },
            explanation: "Tú comes, nosotros vivimos, ellos escriben.",
          }),
        ],
        ["Yo hablo español", "Tú come paella"].map(slate),
        ["Nosotros viven en Bucarest", "Ella lee mucho"].map(slate),
        ["Ellos escribe postales", "Vosotros viajáis en tren"].map(slate),
      ],
    },
  ],
};

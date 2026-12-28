// A1 · Unidad 1 (Somos familia) · Lección 2: El alfabeto y la pronunciación — Las letras del español, sus nombres y los sonidos especiales.
import { img, btn, box, group, card, choice, match, sort, blanks, drag, classify, findErrors } from "../lib/blocks.mjs";

// Alphabet cards. Each plays the clip letra-<slug> of the panel's audio library ("name… example word"; B, Q and Y were remade as letra-be, letra-cu, letra-i-griega).
const WITH_AUDIO = true;
const COLORS = ["blue", "green", "amber", "red", "slate"];
const letter = ([up, slug, name, word], i) =>
  card({ icon: "message", label: `${up} ${up.toLowerCase()}` }, `${name} — ${word}`, { color: COLORS[i % 5], ...(WITH_AUDIO ? { audio: `letra-${slug}` } : {}) });
const rowsOf = (cards, n) => cards.reduce((rows, c, i) => (i % n ? rows[rows.length - 1].push(c) : rows.push([c]), rows), []);

const AJ = [
  ["A", "a", "a", "avión"], ["B", "be", "be", "Barcelona"], ["C", "c", "ce", "café"], ["D", "d", "de", "día"], ["E", "e", "e", "España"],
  ["F", "f", "efe", "foto"], ["G", "g", "ge", "gato"], ["H", "h", "hache", "hotel"], ["I", "i", "i", "Ibiza"], ["J", "j", "jota", "jamón"],
];
const KS = [
  ["K", "k", "ka", "kilo"], ["L", "l", "ele", "libro"], ["M", "m", "eme", "Madrid"], ["N", "n", "ene", "noche"], ["Ñ", "enye", "eñe", "mañana"],
  ["O", "o", "o", "océano"], ["P", "p", "pe", "Paula"], ["Q", "cu", "cu", "queso"], ["R", "r", "erre", "Rumania"], ["S", "s", "ese", "Sevilla"],
];
const TZ = [
  ["T", "t", "te", "taxi"], ["U", "u", "u", "uno"], ["V", "v", "uve", "Valencia"], ["W", "w", "uve doble", "wifi"], ["X", "x", "equis", "xilófono"],
  ["Y", "i-griega", "i griega", "yo"], ["Z", "z", "zeta", "Zaragoza"],
];
export default {
  lesson: "a2f54979-51aa-43c1-912c-3eeb3e7e89b2",
  pages: [
    {
      key: "alfabeto-1",
      title: "El alfabeto (A–J)",
      description: "Toca cada letra: ¿cómo se llama?",
      vocab: [
        ["el alfabeto", "alfabetul", "the alphabet"],
        ["la letra", "litera", "the letter"],
        ["el avión", "avionul", "the plane"],
        ["el café", "cafeaua", "the coffee"],
        ["el día", "ziua", "the day"],
        ["la foto", "fotografia", "the photo"],
        ["el gato", "pisica", "the cat"],
        ["el hotel", "hotelul", "the hotel"],
        ["el jamón", "șunca", "the ham"],
      ],
      rows: rowsOf(AJ.map(letter), 5),
    },
    {
      key: "alfabeto-2",
      title: "El alfabeto (K–S)",
      description: "Toca cada letra: ¿cómo se llama?",
      vocab: [
        ["el kilo", "kilogramul", "the kilo"],
        ["el libro", "cartea", "the book"],
        ["la noche", "noaptea", "the night"],
        ["mañana", "dimineața / mâine", "morning / tomorrow"],
        ["el océano", "oceanul", "the ocean"],
        ["el queso", "brânza", "the cheese"],
      ],
      rows: [...rowsOf(KS.map((l, i) => letter(l, i + AJ.length)), 5), ["La **Ñ** va después de la **N**."]],
    },
    {
      key: "alfabeto-3",
      title: "El alfabeto (T–Z)",
      description: "Toca cada letra: ¿cómo se llama?",
      vocab: [
        ["deletrear", "a spune pe litere", "to spell"],
        ["¿Cómo se escribe?", "Cum se scrie?", "How do you spell it?"],
        ["el taxi", "taxiul", "the taxi"],
        ["uno", "unu", "one"],
        ["el wifi", "wifi-ul", "the wifi"],
        ["el xilófono", "xilofonul", "the xylophone"],
        ["yo", "eu", "I"],
      ],
      rows: [...rowsOf(TZ.map((l, i) => letter(l, i + AJ.length + KS.length)), 4), ["En español hay **27 letras**."]],
    },
    {
      key: "sonidos",
      title: "Sonidos especiales",
      description: "Toca las cartas.",
      vocab: [
        ["el cine", "cinematograful", "the cinema"],
        ["el perro", "câinele", "the dog"],
      ],
      rows: [
        [
          card({ icon: "lightbulb", label: "H" }, "No suena: hola, hotel.", { color: "slate" }),
          card({ icon: "lightbulb", label: "B = V" }, "Suenan igual: Barcelona, Valencia.", { color: "blue" }),
          card({ icon: "lightbulb", label: "C" }, "ca, co, cu: café. ce, ci (como la Z): Barcelona.", { color: "green" }),
          card({ icon: "lightbulb", label: "J · ge, gi" }, "Suenan fuerte: jamón, Girona.", { color: "amber" }),
        ],
        [
          card({ icon: "lightbulb", label: "QU" }, "que, qui: la U no suena: queso.", { color: "red" }),
          card({ icon: "lightbulb", label: "LL = Y" }, "Suenan igual: Sevilla, yo.", { color: "blue" }),
          card({ icon: "lightbulb", label: "R · RR" }, "Suena fuerte con RR y al principio: perro, Rumania.", { color: "green" }),
          card({ icon: "lightbulb", label: "Ñ" }, "Como «ni»: España, mañana.", { color: "amber" }),
        ],
      ],
    },
    {
      key: "nombre-letra",
      title: "¿Cómo se llama la letra?",
      description: "Une cada letra con su nombre.",
      rows: [
        ["H", "J", "Ñ", "Q"].map((l) => btn(l, { color: "blue", size: "LARGE" })),
        ["V", "W", "Y", "Z"].map((l) => btn(l, { color: "blue", size: "LARGE" })),
        ["jota", "zeta", "cu", "hache"].map((l) => btn(l, { color: "green" })),
        ["uve doble", "i griega", "eñe", "uve"].map((l) => btn(l, { color: "green" })),
        [
          match({ pairs: [["H", "hache"], ["J", "jota"], ["Ñ", "eñe"], ["Q", "cu"], ["V", "uve"], ["W", "uve doble"], ["Y", "i griega"], ["Z", "zeta"]], explanation: "¡Muy bien! Ya sabes los nombres de las letras más difíciles." }),
        ],
      ],
    },
    {
      key: "orden",
      title: "En orden",
      description: "Ordena las letras como en el alfabeto.",
      rows: [
        [sort({ items: ["C", "G", "N", "Ñ", "R", "V", "Z"], explanation: "¡Bien! Recuerda: la Ñ va justo después de la N." })],
        ["N", "C", "Z", "Ñ"].map((l) => btn(l, { color: "amber", size: "LARGE" })),
        ["V", "G", "R"].map((l) => btn(l, { color: "amber", size: "LARGE" })),
      ],
    },
    {
      key: "preguntas-rapidas",
      title: "Preguntas rápidas",
      description: "Elige la respuesta.",
      rows: [
        ...choice("¿Qué letra no suena?", ["*H", "J", "R", "Z"], "La H no suena: «hola» se dice «ola»."),
        ...choice("¿Qué letra no tiene el inglés?", ["N", "*Ñ", "Y", "W"], "La Ñ es una letra del español: España, mañana."),
        ...choice("¿Cómo se llama la letra V?", ["be", "*uve", "uve doble"], "La V se llama «uve». La W es la «uve doble»."),
      ],
    },
    {
      key: "que-palabra",
      title: "¿Qué palabra es?",
      description: "Lee las letras y escribe la palabra.",
      rows: [
        [
          group([[img("chica", "Chica, una gata gris con ojos verdes")], [box("ge · a · te · o")]]),
          group([[img("noche-q", "Paula y Martin duermen; por la ventana, la luna")], [box("ene · o · ce · hache · e")]]),
          group([[img("paula", "Paula, la profesora, sonríe")], [box("pe · a · u · ele · a")]]),
        ],
        [
          group([["### Una ciudad de España"], [box("eme · a · de · erre · i · de")]]),
          group([["### Otra ciudad de España"], [box("zeta · a · erre · a · ge · o · zeta · a")]]),
        ],
        [
          blanks({ blanks: [["ge · a · te · o", "gato"], ["ene · o · ce · hache · e", "noche"], ["pe · a · u · ele · a", "Paula"], ["eme · a · de · erre · i · de", "Madrid"], ["zeta · a · erre · a · ge · o · zeta · a", "Zaragoza"]], explanation: "¡Genial! Gato, noche, Paula, Madrid y Zaragoza." }),
        ],
      ],
    },
    {
      key: "letra-falta",
      title: "¿Qué letra falta?",
      description: "Arrastra la letra que falta.",
      rows: [
        [group([["H", "J", "Ñ", "Z"], ["V", "B", "G"]].map((r) => r.map((l) => btn(l, { color: "blue", size: "LARGE" }))))],
        [box("_otel"), box("_amón"), box("Espa_a")],
        [box("_aragoza"), box("_alencia"), box("_arcelona")],
        [
          drag({ items: ["H", "J", "Ñ", "Z", "V", "B", "G"], targets: [["_otel", "H"], ["_amón", "J"], ["Espa_a", "Ñ"], ["_aragoza", "Z"], ["_alencia", "V"], ["_arcelona", "B"]], explanation: "¡Muy bien! La H no suena, y la B y la V suenan igual: hay que saber cómo se escriben." }),
        ],
      ],
    },
    {
      key: "c-cafe-cine",
      title: "¿Café o Barcelona?",
      description: "¿Cómo suena la C?",
      rows: [
        [group([["### C como en **café**"]], { id: "g-k" }), group([["### C como en **Barcelona**"]], { id: "g-z" })],
        ["Córdoba", "Valencia", "Cádiz", "Alicante"].map((w) => btn(w, { color: "blue" })),
        ["Ceuta", "Cuenca", "cine", "Costa Brava"].map((w) => btn(w, { color: "blue" })),
        [
          classify({ prompt: "Arrastra cada palabra a su grupo.", categories: [["g-k", "Córdoba", "Cádiz", "Cuenca", "Costa Brava"], ["g-z", "Valencia", "Alicante", "Ceuta", "cine"]], explanation: "Con a, o, u la C suena como en «café»; con e, i suena como la Z." }),
        ],
      ],
    },
    {
      key: "martin-deletrea",
      title: "Martin deletrea",
      description: "",
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), "### ¿Cómo se escribe **Cádiz**?\nMartin dice:"],
        [findErrors({ prompt: "Toca las letras que están mal.", items: ["ce", "a", "te", "i", "ese"], errors: { te: "de", ese: "zeta" }, explanation: "Cádiz se escribe ce · a · de · i · zeta." })],
        ["ce", "a", "te", "i", "ese"].map((l) => btn(l, { color: "slate", size: "LARGE" })),
      ],
    },
  ],
};

// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 5: Los demostrativos — Este, ese, aquel: ¿aquí, ahí o allí?
import { img, btn, box, group, card, choice, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its demonstrative (it is the answer).
const ALT = {
  "cosa-libro": "Un objeto verde con páginas", "cosas-libro": "Tres veces el mismo dibujo: un objeto verde con páginas",
  "cosa-maleta": "Equipaje rojo para viajar", "cosas-maleta": "Tres veces el mismo dibujo: equipaje rojo para viajar",
  "cosa-foto": "Una imagen de montañas", "cosas-foto": "Tres veces el mismo dibujo: una imagen de montañas",
  "cosa-mapa": "Un papel con una ruta y una marca roja", "cosas-mapa": "Tres veces el mismo dibujo: un papel con una ruta y una marca roja",
  "cosa-hotel": "Un edificio con muchas ventanas", "cosas-hotel": "Tres veces el mismo dibujo: un edificio con muchas ventanas",
  "cosa-casa": "Un edificio pequeño con techo rojo", "cosas-casa": "Tres veces el mismo dibujo: un edificio pequeño con techo rojo",
  "cosa-avion": "Un vehículo blanco y rojo en el cielo", "cosas-avion": "Tres veces el mismo dibujo: un vehículo blanco y rojo en el cielo",
  "cosas-museo": "Tres veces el mismo dibujo: un edificio con columnas", "cosas-llave": "Tres veces el mismo dibujo: un objeto de metal para abrir puertas",
  "cosa-queso": "Un trozo amarillo con agujeros", martin: "Martin, un chico con barba que sonríe",
  "demostrativo-este-telefono-q": "Paula habla con Martin; el teléfono está al lado de Paula",
  "demostrativo-esa-maleta-q": "Martin habla con Paula; la maleta está al lado de Paula",
  "demostrativo-aquel-hotel-q": "Paula habla con Martin; el hotel está lejos de los dos",
  "demostrativo-estas-llaves-q": "Martin habla con Paula; las tres llaves están al lado de Martin",
  "demostrativo-esos-libros-q": "Paula habla con Martin; los tres libros están al lado de Martin",
  "demostrativo-aquellas-casas-q": "Martin habla con Paula; las tres casas están lejos de los dos",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
// Same colours as the marks on the ground in the pictures: aquí green, ahí amber.
const flip = (name, label, back, color) => card({ img: name, alt: ALT[name], label }, back, { color });

// One framed picture with its three answers ("*" marks the right one).
const ASK = {
  "este-telefono": [["*este", "ese", "aquel"], "Paula habla y el teléfono está aquí, con Paula: «este teléfono»."],
  "esa-maleta": [["esta", "*esa", "aquella"], "Martin habla y la maleta está ahí, con Paula: «esa maleta»."],
  "aquel-hotel": [["este", "ese", "*aquel"], "El hotel no está con Paula y no está con Martin. Está allí: «aquel hotel»."],
  "estas-llaves": [["estos", "*estas", "esas"], "Martin habla y las llaves están aquí, con Martin: «estas llaves»."],
  "esos-libros": [["*esos", "estos", "ese"], "Paula habla y los tres libros están ahí, con Martin: «esos libros»."],
  "aquellas-casas": [["aquella", "esas", "*aquellas"], "Las tres casas están allí: «aquellas casas»."],
};
const askRows = (keys) => [
  keys.map((k) => group([[pic(`demostrativo-${k}-q`)], ASK[k][0].map((a, i) => word(a.replace("*", ""), { id: `q-${k}-${i}` }))])),
  keys.map((k) => question({ answers: ASK[k][0].map((_, i) => `q-${k}-${i}`), correct: `q-${k}-${ASK[k][0].findIndex((a) => a.startsWith("*"))}`, explanation: ASK[k][1] })),
];

const TALK = [
  "— Perdona, ¿esta maleta es tu maleta?", "— No, esa maleta es de Paula.", "— ¿Y aquella maleta pequeña?",
  "— ¡Sí! Aquella maleta es mi maleta.", "— ¿Y estas llaves? ¿De quién son?", "— Esas llaves son de Paula. ¡Gracias!",
];

// [id, picture, place, noun, answer]
const DRAG = [
  [["hotel", "cosa-hotel", "aquí", "hotel", "este"], ["foto", "cosa-foto", "aquí", "foto", "esta"], ["libros", "cosas-libro", "aquí", "libros", "estos"], ["maletas", "cosas-maleta", "aquí", "maletas", "estas"]],
  [["avion", "cosa-avion", "allí", "avión", "aquel"], ["casa", "cosa-casa", "allí", "casa", "aquella"], ["museos", "cosas-museo", "allí", "museos", "aquellos"], ["llaves", "cosas-llave", "allí", "llaves", "aquellas"]],
];
const WRITE = [
  [["queso", "cosa-queso", "aquí", "queso", "este"], ["wfoto", "cosa-foto", "ahí", "foto", "esa"], ["wcasa", "cosa-casa", "allí", "casa", "aquella"], ["wllaves", "cosas-llave", "ahí", "llaves", "esas"]],
  [["aviones", "cosas-avion", "allí", "aviones", "aquellos"], ["wmaleta", "cosa-maleta", "aquí", "maleta", "esta"], ["mapa", "cosa-mapa", "ahí", "mapa", "ese"], ["hoteles", "cosas-hotel", "aquí", "hoteles", "estos"]],
];
const gaps = (table) => table.map((row) => row.map(([id, x, place, noun]) => group([[pic(x)], [`### ${place}`], [box(`___ ${noun}`, { id: `b-${id}` })]])));

export default {
  lesson: "02ad9dfa-c23c-4f45-af21-e08a20e5b615",
  pages: [
    {
      key: "aqui-ahi-alli",
      title: "¿Aquí, ahí o allí?",
      description: "",
      slide: true,
      vocab: [
        ["aquí", "aici", "here"], ["ahí", "acolo (lângă tine)", "there (near you)"], ["allí", "acolo (departe)", "over there (far away)"],
      ],
      rows: [
        [
          img("demostrativo-lugares", "Paula habla con Martin. Aquí: un libro al lado de Paula. Ahí: un libro al lado de Martin. Allí: un libro lejos de los dos"),
          "**Paula habla:**\n## aquí → este libro\n## ahí → ese libro\n## allí → aquel libro",
        ],
      ],
    },
    {
      key: "este-ese-aquel",
      title: "Este, ese, aquel",
      description: "",
      slide: true,
      vocab: [
        ["los demostrativos", "demonstrativele", "demonstratives"], ["este libro", "cartea aceasta", "this book"],
        ["ese libro", "cartea aceea (lângă tine)", "that book (near you)"], ["aquel libro", "cartea aceea (departe)", "that book (over there)"],
      ],
      rows: [
        [
          group([[img("demostrativo-este", "Paula dice: «Este libro». El libro está al lado de Paula")], ["## este\n**aquí**, con Paula"]]),
          group([[img("demostrativo-ese", "Paula dice: «Ese libro». El libro está al lado de Martin")], ["## ese\n**ahí**, con Martin"]]),
          group([[img("demostrativo-aquel", "Paula dice: «Aquel libro». El libro está lejos de los dos")], ["## aquel\n**allí**"]]),
        ],
      ],
    },
    {
      key: "formas",
      title: "Este, esta, estos, estas",
      description: "",
      slide: true,
      vocab: [
        ["esta maleta", "valiza aceasta", "this suitcase"], ["estos libros", "cărțile acestea", "these books"], ["estas maletas", "valizele acestea", "these suitcases"],
        ["esos / esas", "aceia / acelea (lângă tine)", "those (near you)"], ["aquellos / aquellas", "aceia / acelea (departe)", "those (over there)"],
      ],
      rows: [
        [
          group([[pic("cosa-libro")], ["### el libro\n**este** libro\n**ese** libro\n**aquel** libro"]]),
          group([[pic("cosa-maleta")], ["### la maleta\n**esta** maleta\n**esa** maleta\n**aquella** maleta"]]),
          group([[pic("cosas-libro")], ["### los libros\n**estos** libros\n**esos** libros\n**aquellos** libros"]]),
          group([[pic("cosas-maleta")], ["### las maletas\n**estas** maletas\n**esas** maletas\n**aquellas** maletas"]]),
        ],
      ],
    },
    {
      key: "tarjetas",
      title: "Di la frase",
      description: "Mira el lugar y di la frase. Después, toca la tarjeta.",
      rows: [
        [flip("cosa-mapa", "aquí · el mapa", "este mapa", "green"), flip("cosa-foto", "ahí · la foto", "esa foto", "amber"), flip("cosa-avion", "allí · el avión", "aquel avión", "blue")],
        [flip("cosas-llave", "aquí · las llaves", "estas llaves", "green"), flip("cosas-hotel", "ahí · los hoteles", "esos hoteles", "amber"), flip("cosas-casa", "allí · las casas", "aquellas casas", "blue")],
      ],
    },
    {
      key: "clasifica",
      title: "¿Dónde está?",
      description: "Arrastra cada frase a su lugar.",
      rows: [
        [group([["### Aquí"]], { id: "g-aqui" }), group([["### Ahí"]], { id: "g-ahi" }), group([["### Allí"]], { id: "g-alli" })],
        [word("esa silla"), word("aquel tren"), word("este café"), word("aquellas casas"), word("esos libros")],
        [word("estas fotos"), word("aquella playa"), word("ese gato"), word("estos churros"), word("esta mesa")],
        [
          classify({
            prompt: "¿Aquí, ahí o allí?",
            categories: [["g-aqui", "este café", "estas fotos", "estos churros", "esta mesa"], ["g-ahi", "esa silla", "esos libros", "ese gato"], ["g-alli", "aquel tren", "aquellas casas", "aquella playa"]],
            explanation: "¡Muy bien! Este → aquí. Ese → ahí. Aquel → allí.",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "¿Quién habla? ¿Dónde está la cosa? Elige la palabra.",
      rows: [...askRows(["este-telefono", "esa-maleta", "aquel-hotel"]), ...askRows(["estas-llaves", "esos-libros", "aquellas-casas"])],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "¿Masculino o femenino? ¿Uno o más? Arrastra las palabras.",
      rows: [
        ...gaps(DRAG),
        [group([["estos", "aquella", "esta", "aquellos"].map((w) => word(w)), ["aquel", "estas", "aquellas", "este"].map((w) => word(w))])],
        [
          drag({
            items: ["estos", "aquella", "esta", "aquellos", "aquel", "estas", "aquellas", "este"],
            targets: DRAG.flat().map(([id, , , , answer]) => [`b-${id}`, answer]),
            explanation: "¡Perfecto! El hotel → este hotel. La foto → esta foto. Los libros → estos libros. Las maletas → estas maletas.",
          }),
        ],
      ],
    },
    {
      key: "uno-y-tres",
      title: "De uno a tres",
      description: "Une uno con dos o más.",
      rows: [
        [
          group(["este museo", "esa llave", "aquel hotel", "esta foto", "ese mapa", "aquella casa"].map((w) => [word(w)])),
          group(["esos mapas", "estas fotos", "aquellas casas", "estos museos", "esas llaves", "aquellos hoteles"].map((w) => [slate(w)])),
        ],
        [
          match({
            pairs: [["este museo", "estos museos"], ["esa llave", "esas llaves"], ["aquel hotel", "aquellos hoteles"], ["esta foto", "estas fotos"], ["ese mapa", "esos mapas"], ["aquella casa", "aquellas casas"]],
            explanation: "¡Genial! Atención: este → estos, ese → esos, aquel → aquellos.",
          }),
        ],
      ],
    },
    {
      key: "quien-habla",
      title: "¿Quién habla?",
      description: "Mira dónde están las cosas. ¿Quién dice la frase?",
      rows: [
        [img("demostrativo-quien", "Paula y Martin. Al lado de Paula, un mapa. Al lado de Martin, tres libros. Lejos, un hotel")],
        ...[
          ["1. «Este mapa es de Madrid.»", 0, "El mapa está con Paula. Paula dice «este mapa»."],
          ["2. «Ese mapa es muy grande.»", 1, "El mapa está con Paula. Martin dice «ese mapa»."],
          ["3. «¿De quién son esos libros?»", 0, "Los libros están con Martin. Paula dice «esos libros»."],
          ["4. «Me gustan estos libros.»", 1, "Los libros están con Martin. Martin dice «estos libros»."],
        ].map(([q, right, why]) => choice(q, ["Paula", "Martin"].map((n, i) => (i === right ? `*${n}` : n)), why)).flat(),
      ],
    },
    {
      key: "conversacion",
      title: "¿De quién es esta maleta?",
      description: "En el hotel, el camarero pregunta y Martin responde. Ordena las frases.",
      rows: [
        [img("gente-camarero", "Un hombre con un café y un zumo"), pic("martin"), pic("cosas-maleta"), pic("cosas-llave")],
        ...[2, 5, 0, 3, 4, 1].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! El camarero dice «esta maleta» (aquí) y Martin dice «esa maleta» (ahí)." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el lugar y escribe: este, esa, aquellos…",
      rows: [
        ...gaps(WRITE),
        [
          blanks({
            blanks: WRITE.flat().map(([id, , , , answer]) => [`b-${id}`, answer]),
            explanation: "¡Genial! Atención: el mapa es masculino → «ese mapa». La foto es femenino → «esa foto».",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Martin habla de su viaje.",
      rows: [
        [pic("martin")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Aquel hotel es grande", "Este casa es pequeña", "Esta mapa es de Madrid", "Me gustan aquellos museos", "Esa llaves son de Paula", "Esos libros son mis libros"],
            errors: { "Este casa es pequeña": "Esta casa es pequeña", "Esta mapa es de Madrid": "Este mapa es de Madrid", "Esa llaves son de Paula": "Esas llaves son de Paula" },
            explanation: "La casa → esta casa. El mapa → este mapa. Las llaves → esas llaves.",
          }),
        ],
        ["Aquel hotel es grande", "Este casa es pequeña"].map(slate),
        ["Esta mapa es de Madrid", "Me gustan aquellos museos"].map(slate),
        ["Esa llaves son de Paula", "Esos libros son mis libros"].map(slate),
      ],
    },
  ],
};

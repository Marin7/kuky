// A1 · Unidad 1 (Somos familia) · Lección 4: El artículo determinado e indeterminado — Masculino y femenino, singular y plural: los artículos el, la, los, las.
import { img, btn, box, group, card, choice, drag, match, classify, blanks, findErrors } from "../lib/blocks.mjs";

// cosa-<x> = one thing, cosas-<x> = three. The alt text describes the picture without its article.
const ONE = {
  libro: "Un objeto verde con páginas", museo: "Un edificio con columnas", queso: "Un trozo amarillo con agujeros", telefono: "Una pantalla con iconos",
  hotel: "Un edificio con muchas ventanas", avion: "Un vehículo blanco y rojo en el cielo", mapa: "Un papel con una ruta y una marca roja", dia: "Sol y cielo azul",
  maleta: "Equipaje rojo para viajar", casa: "Un edificio pequeño con techo rojo", playa: "Mar, arena y sol", llave: "Un objeto de metal para abrir puertas",
  habitacion: "Una cama, una ventana y una lámpara", foto: "Una imagen de montañas", mano: "Cinco dedos",
};
const one = (x, caption) => img(`cosa-${x}`, ONE[x], caption ? { caption } : undefined);
const many = (x) => img(`cosas-${x}`, `Tres veces el mismo dibujo: ${ONE[x].toLowerCase()}`);
const word = (w, o) => btn(w, { color: "blue", ...o });
const noun = (x, back, color) => card({ img: `cosa-${x}`, alt: ONE[x] }, back, { color });
const pair = (x, singular, plural) => group([[one(x), many(x)], [`### ${singular}`, `### ${plural}`]]);

export default {
  lesson: "286b8aba-2a64-4178-9a7b-4920be654b12",
  pages: [
    {
      key: "el-o-la",
      title: "¿El o la?",
      description: "",
      slide: true,
      vocab: [
        ["el / la", "articolul hotărât: masculin / feminin (singular)", "the (masculine / feminine)"],
        ["masculino", "masculin", "masculine"], ["femenino", "feminin", "feminine"],
        ["el libro", "cartea", "book"], ["el museo", "muzeul", "museum"], ["el queso", "brânza", "cheese"],
        ["la maleta", "valiza", "suitcase"], ["la casa", "casa", "house"], ["la playa", "plaja", "beach"],
      ],
      rows: [
        [
          group([["## El · masculino"], [one("libro"), one("museo"), one("queso")], ["**el** libr**o**", "**el** muse**o**", "**el** ques**o**"]]),
          group([["## La · femenino"], [one("maleta"), one("casa"), one("playa")], ["**la** malet**a**", "**la** cas**a**", "**la** play**a**"]]),
        ],
      ],
    },
    {
      key: "uno-o-mas",
      title: "Los y las",
      description: "",
      slide: true,
      vocab: [
        ["los / las", "articolul hotărât: masculin / feminin (plural)", "the (plural, masculine / feminine)"],
        ["el hotel / los hoteles", "hotelul / hotelurile", "hotel / hotels"],
        ["la llave / las llaves", "cheia / cheile", "key / keys"],
      ],
      rows: [
        [pair("libro", "**el** libro", "**los** libro**s**"), pair("maleta", "**la** maleta", "**las** maleta**s**")],
        [pair("hotel", "**el** hotel", "**los** hotel**es**"), pair("llave", "**la** llave", "**las** llave**s**")],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "Estas palabras son diferentes. Mira el dibujo, di la palabra y toca la tarjeta.",
      vocab: [
        ["diferente", "diferit", "different"],
        ["el mapa", "harta", "map"], ["el día", "ziua", "day"], ["el hotel", "hotelul", "hotel"], ["el avión", "avionul", "plane"],
        ["la foto", "fotografia", "photo"], ["la mano", "mâna", "hand"], ["la llave", "cheia", "key"], ["la habitación", "camera", "room"],
      ],
      rows: [
        [noun("mapa", "el mapa", "blue"), noun("dia", "el día", "blue"), noun("hotel", "el hotel", "blue"), noun("avion", "el avión", "blue")],
        [noun("foto", "la foto", "red"), noun("mano", "la mano", "red"), noun("llave", "la llave", "red"), noun("habitacion", "la habitación", "red")],
        ["Aprende la palabra con **el** o **la**: no «mapa», sino **el mapa**."],
      ],
    },
    {
      key: "o-y-a",
      title: "¿Masculino o femenino?",
      description: "Mira el final de la palabra: ¿-o o -a?",
      vocab: [["el teléfono", "telefonul", "phone"], ["la gata", "pisica", "cat (female)"], ["el final", "sfârșitul", "end"]],
      rows: [
        [group([["### El"]], { id: "g-el" }), group([["### La"]], { id: "g-la" })],
        [one("libro", "libro"), one("playa", "playa"), one("telefono", "teléfono"), one("casa", "casa")],
        [img("chica", "Chica, gris y con ojos verdes", { caption: "gata" }), one("queso", "queso"), one("maleta", "maleta"), one("museo", "museo")],
        [
          classify({
            prompt: "Pon cada dibujo en su grupo.",
            categories: [["g-el", "cosa-libro", "cosa-telefono", "cosa-queso", "cosa-museo"], ["g-la", "cosa-playa", "cosa-casa", "chica", "cosa-maleta"]],
            explanation: "¡Muy bien! Muchas palabras con -o son masculinas y muchas palabras con -a son femeninas.",
          }),
        ],
      ],
    },
    {
      key: "dibujo-palabra",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        [one("llave"), one("mapa"), one("mano")],
        [one("avion"), one("habitacion"), one("dia")],
        [word("la habitación"), word("el día"), word("la llave")],
        [word("la mano"), word("el avión"), word("el mapa")],
        [
          match({
            pairs: [["cosa-llave", "la llave"], ["cosa-mapa", "el mapa"], ["cosa-mano", "la mano"], ["cosa-avion", "el avión"], ["cosa-habitacion", "la habitación"], ["cosa-dia", "el día"]],
            explanation: "¡Genial! «Mapa» y «día» terminan en -a, pero son masculinas. «Mano» termina en -o, pero es femenina.",
          }),
        ],
      ],
    },
    {
      key: "escribe-el-la",
      title: "Escribe el o la",
      description: "Mira el dibujo y escribe la palabra que falta.",
      rows: [
        ...[
          [["hotel", "hotel"], ["foto", "foto"], ["playa", "playa"]],
          [["mapa", "mapa"], ["llave", "llave"], ["museo", "museo"]],
        ].map((row) => row.map(([x, w]) => group([[one(x)], [box(`___ ${w}`, { id: `a-${x}` })]]))),
        [
          blanks({
            blanks: [["a-hotel", "el"], ["a-foto", "la"], ["a-playa", "la"], ["a-mapa", "el"], ["a-llave", "la"], ["a-museo", "el"]],
            explanation: "¡Perfecto! Recuerda las dos palabras diferentes: el mapa y la foto.",
          }),
        ],
      ],
    },
    {
      key: "hay-tres",
      title: "¿Los o las?",
      description: "Arrastra las palabras a su dibujo.",
      rows: [
        ...[["casa", "avion", "foto"], ["mapa", "llave", "museo"]].map((row) => row.map((x) => group([[many(x)], [box("", { id: `p-${x}` })]]))),
        [group([
          [word("los mapas"), word("las casas"), word("los fotos"), word("los museos")],
          [word("las llaves"), word("las mapas"), word("las fotos"), word("los aviones")],
        ])],
        [
          drag({
            items: ["los mapas", "las casas", "los fotos", "los museos", "las llaves", "las mapas", "las fotos", "los aviones"],
            targets: [["p-casa", "las casas"], ["p-avion", "los aviones"], ["p-foto", "las fotos"], ["p-mapa", "los mapas"], ["p-llave", "las llaves"], ["p-museo", "los museos"]],
            explanation: "¡Muy bien! El mapa, los mapas. La foto, las fotos.",
          }),
        ],
      ],
    },
    {
      key: "cuatro-grupos",
      title: "El, la, los, las",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [
          group([["### El"], [one("libro")]], { id: "c-el" }),
          group([["### La"], [one("casa")]], { id: "c-la" }),
          group([["### Los"], [many("libro")]], { id: "c-los" }),
          group([["### Las"], [many("casa")]], { id: "c-las" }),
        ],
        [word("hoteles"), word("mano"), word("teléfono"), word("playas")],
        [word("mapa"), word("maletas"), word("días"), word("habitación")],
        [
          classify({
            prompt: "¿El, la, los o las?",
            categories: [["c-el", "teléfono", "mapa"], ["c-la", "mano", "habitación"], ["c-los", "hoteles", "días"], ["c-las", "playas", "maletas"]],
            explanation: "¡Perfecto! Las palabras con -s al final son plurales: usamos «los» o «las».",
          }),
        ],
      ],
    },
    {
      key: "plural",
      title: "De uno a tres",
      description: "Elige el plural correcto.",
      vocab: [["el singular", "singularul", "singular"], ["el plural", "pluralul", "plural"], ["la vocal", "vocala", "vowel"], ["la consonante", "consoana", "consonant"]],
      rows: [
        ["casa → casa**s**\nhotel → hotel**es**"],
        ...choice("la playa → ¿…?", ["los playas", "*las playas", "las playaes"], "«Playa» termina en vocal: + s. Es femenina: las playas."),
        ...choice("el hotel → ¿…?", ["*los hoteles", "los hotels", "las hoteles"], "«Hotel» termina en consonante: + es. Es masculina: los hoteles."),
        ...choice("el día → ¿…?", ["las días", "el días", "*los días"], "«Día» es masculina: el día, los días. ¡Como en «buenos días»!"),
        ...choice("la habitación → ¿…?", ["las habitacións", "*las habitaciones", "los habitaciones"], "«Habitación» termina en consonante: + es. En plural no lleva tilde: habitaciones."),
      ],
    },
    {
      key: "escribe-plural",
      title: "Escribe el plural",
      description: "Mira el dibujo y escribe las dos palabras: los libros, las casas…",
      rows: [
        ...[
          [["maleta", "la maleta"], ["museo", "el museo"], ["llave", "la llave"]],
          [["foto", "la foto"], ["hotel", "el hotel"], ["avion", "el avión"]],
        ].map((row) => row.map(([x, w]) => group([[many(x)], [box(`${w} → ___`, { id: `e-${x}` })]]))),
        [
          blanks({
            blanks: [["e-maleta", "las maletas"], ["e-museo", "los museos"], ["e-llave", "las llaves"], ["e-foto", "las fotos"], ["e-hotel", "los hoteles"], ["e-avion", "los aviones"]],
            explanation: "¡Genial! «Avión» lleva tilde, pero «aviones» no.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [one("mapa"), one("foto"), many("maleta"), many("hotel")],
        [
          findErrors({
            prompt: "Toca las tres palabras que están mal.",
            items: ["la mapa", "la casa", "los museos", "el foto", "las llaves", "los maletas", "el día", "los hoteles"],
            errors: { "la mapa": "el mapa", "el foto": "la foto", "los maletas": "las maletas" },
            explanation: "El mapa es masculino. La foto y las maletas son femeninas.",
          }),
        ],
        ["la mapa", "la casa", "los museos", "el foto"].map((w) => btn(w, { color: "slate", size: "LARGE" })),
        ["las llaves", "los maletas", "el día", "los hoteles"].map((w) => btn(w, { color: "slate", size: "LARGE" })),
      ],
    },
  ],
};

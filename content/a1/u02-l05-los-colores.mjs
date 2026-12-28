// A1 · Unidad 2 (Mi casa es tu casa) · Lección 5: Los colores — Los nombres de los colores; ¿De qué color es?
import { img, btn, box, group, card, choice, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt texts never name the colour (it is the answer).
const SPLASH = "Pintura de color";
const splash = (c) => img(`color-${c}`, SPLASH);
const paint = (c, word = c) => card({ img: `color-${c}`, alt: SPLASH }, word, { color: "slate" });
const blue = (w) => btn(w, { color: "blue" });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const mix = (c, alt) => group([[img(`mezcla-${c}`, alt)], [box("Es…", { id: `m-${c}` })]]);
const flag = (slug, name) => img(`bandera-${slug}`, `La bandera de ${name}`);
const write = (pic, alt, label, id) => group([[img(pic, alt)], [box(label, { id: `w-${id}` })]]);

const TALK = [
  "— Buenas tardes. ¿Dónde está mi maleta?", "— ¡Hola! ¿De qué color es tu maleta?", "— Es morada.",
  "— ¿Morada? ¿Es pequeña?", "— No, es muy grande.", "— ¡Mira! Está aquí.",
];

export default {
  lesson: "e5cc6751-5d34-43db-86c9-9da52db0da0c",
  pages: [
    {
      key: "colores-1",
      title: "Los colores (1)",
      description: "Mira el color, di la palabra y gira la tarjeta.",
      vocab: [
        ["el color", "culoarea", "colour"], ["rojo", "roșu", "red"], ["amarillo", "galben", "yellow"], ["azul", "albastru", "blue"],
        ["verde", "verde", "green"], ["blanco", "alb", "white"], ["negro", "negru", "black"],
      ],
      rows: [[paint("rojo"), paint("amarillo"), paint("azul")], [paint("verde"), paint("blanco"), paint("negro")]],
    },
    {
      key: "colores-2",
      title: "Los colores (2)",
      description: "Mira el color, di la palabra y gira la tarjeta.",
      vocab: [["gris", "gri", "grey"], ["marrón", "maro", "brown"], ["rosa", "roz", "pink"], ["naranja", "portocaliu", "orange"], ["morado", "mov", "purple"]],
      rows: [[paint("gris"), paint("marron", "marrón"), paint("rosa")], [paint("naranja"), paint("morado")]],
    },
    {
      key: "de-que-color",
      title: "¿De qué color es?",
      description: "",
      slide: true,
      vocab: [["¿De qué color es?", "Ce culoare are?", "What colour is it?"], ["el coche", "mașina", "car"], ["cambia / no cambia", "se schimbă / nu se schimbă", "it changes / it does not change"]],
      rows: [
        [
          group([[img("coche-rojo", "Un coche"), img("casa-rojo", "Una casa")], ["### -o / -a: cambia\nEl coche es roj**o**.\nLa casa es roj**a**."]]),
          group([[img("coche-verde", "Un coche"), img("casa-verde", "Una casa")], ["### verde: no cambia\nEl coche es **verde**.\nLa casa es **verde**."]]),
        ],
        ["**-o / -a:** rojo, blanco, negro, amarillo, morado", "**No cambia:** verde, azul, gris, marrón, rosa, naranja"],
      ],
    },
    {
      key: "une-color",
      title: "Une el color y la palabra",
      description: "Haz clic en un color y después en su palabra.",
      rows: [
        [splash("azul"), splash("negro"), splash("rosa"), splash("marron")],
        [splash("gris"), splash("amarillo"), splash("morado"), splash("naranja")],
        [blue("morado"), blue("gris"), blue("azul"), blue("naranja")],
        [blue("rosa"), blue("amarillo"), blue("marrón"), blue("negro")],
        [
          match({
            pairs: [["color-azul", "azul"], ["color-negro", "negro"], ["color-rosa", "rosa"], ["color-marron", "marrón"], ["color-gris", "gris"], ["color-amarillo", "amarillo"], ["color-morado", "morado"], ["color-naranja", "naranja"]],
            explanation: "¡Muy bien! Ocho colores y ocho palabras.",
          }),
        ],
      ],
    },
    {
      key: "mezcla",
      title: "Rojo + amarillo = …",
      description: "¿Qué color es? Arrastra las palabras.",
      rows: [
        [mix("naranja", "Rojo y amarillo"), mix("verde", "Azul y amarillo"), mix("gris", "Blanco y negro")],
        [mix("rosa", "Rojo y blanco"), mix("morado", "Azul y rojo")],
        [group([[blue("gris"), blue("morado"), blue("naranja"), blue("marrón"), blue("rosa"), blue("verde")]])],
        [
          drag({
            items: ["gris", "morado", "naranja", "marrón", "rosa", "verde"],
            targets: ["naranja", "verde", "gris", "rosa", "morado"].map((c) => [`m-${c}`, c]),
            explanation: "¡Perfecto! Rojo y amarillo son naranja; azul y amarillo son verde.",
          }),
        ],
      ],
    },
    {
      key: "cambia",
      title: "¿Cambia o no cambia?",
      description: "El coche es… / La casa es… Pon cada color en su grupo.",
      rows: [
        [group([["### -o / -a\nblanco → blanca"]], { id: "g-si" }), group([["### No cambia\nverde → verde"]], { id: "g-no" })],
        [blue("rojo"), blue("azul"), blue("gris"), blue("negro")],
        [blue("amarillo"), blue("rosa"), blue("morado"), blue("marrón")],
        [classify({ categories: [["g-si", "rojo", "negro", "amarillo", "morado"], ["g-no", "azul", "gris", "rosa", "marrón"]], explanation: "Con -o al final, el color cambia: rojo → roja. Los otros no cambian." })],
      ],
    },
    {
      key: "elige-color",
      title: "¿Rojo o roja?",
      description: "Mira el dibujo y elige.",
      rows: [
        [img("coche-negro", "Un coche")],
        ...choice("¿De qué color es el coche?", ["*Es negro.", "Es negra.", "Es blanco."], "«El coche» es masculino: negro."),
        [img("casa-blanco", "Una casa")],
        ...choice("¿De qué color es la casa?", ["Es blanco.", "*Es blanca.", "Es amarilla."], "«La casa» es femenino: blanca."),
        [img("puerta-azul", "Una puerta")],
        ...choice("¿De qué color es la puerta?", ["Es roja.", "Es azula.", "*Es azul."], "«Azul» no cambia: el coche azul, la puerta azul."),
      ],
    },
    {
      key: "maletas-aeropuerto",
      title: "¿Dónde está mi maleta?",
      description: "Estás en el aeropuerto. Mira las maletas, lee y elige el número.",
      vocab: [["el aeropuerto", "aeroportul", "airport"]],
      rows: [
        [img("cinta-maletas", "Seis maletas de colores en el aeropuerto, con los números del 1 al 6")],
        ...choice("Paula: «Mi maleta es verde.»", ["La 1", "*La 2", "La 5"], "La maleta 2 es verde."),
        ...choice("Martin: «Mi maleta es negra.»", ["*La 3", "La 4", "La 6"], "La maleta 3 es negra."),
        ...choice("Ana: «Mi maleta es rosa.»", ["La 1", "La 6", "*La 4"], "La maleta 4 es rosa."),
        ...choice("¿De qué color es la maleta 6?", ["Es azul.", "*Es amarilla.", "Es roja."], "La maleta 6 es amarilla. ¡La azul es la 5!"),
      ],
    },
    {
      key: "banderas",
      title: "Los colores de las banderas",
      description: "Mira la bandera y arrastra el color.",
      vocab: [["la bandera", "steagul", "flag"]],
      rows: [
        [
          group([[flag("espana", "España")], [box("España: roja y ___", { id: "b-es" })]]),
          group([[flag("rumania", "Rumanía")], [box("Rumanía: azul, amarilla y ___", { id: "b-ro" })]]),
          group([[flag("italia", "Italia")], [box("Italia: ___, blanca y roja", { id: "b-it" })]]),
        ],
        [
          group([[flag("francia", "Francia")], [box("Francia: azul, ___ y roja", { id: "b-fr" })]]),
          group([[flag("alemania", "Alemania")], [box("Alemania: ___, roja y amarilla", { id: "b-de" })]]),
        ],
        [group([[blue("negra"), blue("roja"), blue("rosa"), blue("amarilla"), blue("verde"), blue("blanca")]])],
        [
          drag({
            items: ["negra", "roja", "rosa", "amarilla", "verde", "blanca"],
            targets: [["b-es", "amarilla"], ["b-ro", "roja"], ["b-it", "verde"], ["b-fr", "blanca"], ["b-de", "negra"]],
            explanation: "«La bandera» es femenino: roja, amarilla, blanca, negra. ¡Muy bien!",
          }),
        ],
      ],
    },
    {
      key: "conversacion-maleta",
      title: "En el aeropuerto",
      description: "Martin no tiene su maleta. Ordena la conversación.",
      vocab: [["perdona", "scuză-mă", "excuse me"], ["muy", "foarte", "very"]],
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), img("maleta-morado", "Una maleta"), img("cinta-maletas", "Seis maletas de colores en el aeropuerto")],
        ...[2, 5, 0, 4, 1, 3].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Genial! «¿De qué color es?» → «Es morada»." })],
      ],
    },
    {
      key: "escribe-color",
      title: "Escribe el color",
      description: "Mira el dibujo y escribe el color. ¿-o o -a?",
      rows: [
        [write("animal-gata", "Chica, la gata", "La gata es…", "gata"), write("coche-azul", "Un coche", "El coche es…", "coche"), write("maleta-amarillo", "Una maleta", "La maleta es…", "maleta")],
        [write("puerta-verde", "Una puerta", "La puerta es…", "puerta"), write("casa-rojo", "Una casa", "La casa es…", "casa"), write("cosa-queso", "Un queso", "El queso es…", "queso")],
        [
          blanks({
            blanks: [["w-gata", "gris"], ["w-coche", "azul"], ["w-maleta", "amarilla"], ["w-puerta", "verde"], ["w-casa", "roja"], ["w-queso", "amarillo"]],
            explanation: "¡Genial! La maleta es amarilla, pero el queso es amarillo.",
          }),
        ],
      ],
    },
    {
      key: "errores-colores",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [img("maleta-negro", "Una maleta"), img("puerta-blanco", "Una puerta"), img("coche-verde", "Un coche"), img("casa-amarillo", "Una casa")],
        [
          findErrors({
            prompt: "Mira los dibujos. Toca las dos frases que están mal.",
            items: ["La maleta es negro.", "La puerta es blanca.", "El coche es verde.", "La casa es azul."],
            errors: { "La maleta es negro.": "La maleta es negra.", "La casa es azul.": "La casa es amarilla." },
            explanation: "«La maleta» es femenino: negra. Y la casa del dibujo es amarilla.",
          }),
        ],
        [slate("La maleta es negro."), slate("La puerta es blanca.")],
        [slate("El coche es verde."), slate("La casa es azul.")],
      ],
    },
  ],
};

// A1 · Unidad 2 (Mi casa es tu casa) · Lección 6: El adjetivo y su concordancia — rojo, roja, rojos, rojas; grande, grandes; azul, azules.
import { img, btn, box, group, card, choice, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const blue = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w, o) => btn(w, { color: "slate", size: "LARGE", ...o });
const KIND = { coche: "Un coche", casa: "Una casa", maleta: "Una maleta", puerta: "Una puerta", coches: "Tres coches", casas: "Tres casas", maletas: "Tres maletas", puertas: "Tres puertas" };
const pic = (name) => img(name, KIND[name.split("-")[0]]);
const ADJ = {
  grande: "Dos maletas; una flecha hacia la primera", pequeno: "Dos maletas; una flecha hacia la segunda", nuevo: "Un coche rojo que brilla",
  viejo: "Un coche marrón con humo", bonito: "Una casa con flores y un corazón", feo: "Una casa rota y gris",
};
const adj = (x) => img(`adj-${x}`, ADJ[x]);
const flip = (x, back) => card({ img: `adj-${x}`, alt: ADJ[x] }, back, { color: "blue" });
const gap = (name, label, id) => group([[pic(name)], [box(label, { id })]]);
const ONE = ["El", "coche", "rojo", "es", "de", "Martin"], TWO = ["Las", "maletas", "negras", "son", "de", "Paula"];
const VILLAGE = img("pueblo-blanco", "Un pueblo con casas, puertas, flores y el mar");

export default {
  lesson: "5fa093d0-baa2-4129-ab1f-a7dcce0feaca",
  pages: [
    {
      key: "cuatro-formas",
      title: "Rojo, roja, rojos, rojas",
      description: "",
      slide: true,
      vocab: [
        ["el adjetivo", "adjectivul", "adjective"], ["el coche rojo", "mașina roșie", "the red car"], ["la casa roja", "casa roșie", "the red house"],
        ["los coches rojos", "mașinile roșii", "the red cars"], ["las casas rojas", "casele roșii", "the red houses"],
      ],
      rows: [
        [
          group([[pic("coche-rojo")], ["### el coche roj**o**"]]), group([[pic("casa-rojo")], ["### la casa roj**a**"]]),
          group([[pic("coches-rojo")], ["### los coches roj**os**"]]), group([[pic("casas-rojo")], ["### las casas roj**as**"]]),
        ],
        ["Primero la cosa, después el color: **la casa roja**."],
      ],
    },
    {
      key: "verde-azul",
      title: "Verde, azul: dos formas",
      description: "",
      slide: true,
      vocab: [["verdes", "verzi", "green (plural)"], ["azules", "albastre / albaștri", "blue (plural)"], ["la vocal", "vocala", "vowel"], ["la consonante", "consoana", "consonant"]],
      rows: [
        [
          group([[pic("coche-verde"), pic("coches-verde")], ["### Vocal + s\nel coche verde → los coches verde**s**\nla casa verde → las casas verde**s**"]]),
          group([[pic("puerta-azul"), pic("puertas-azul")], ["### Consonante + es\nla puerta azul → las puertas azul**es**\nel coche gris → los coches gris**es**"]]),
        ],
      ],
    },
    {
      key: "adjetivos-nuevos",
      title: "¿Cómo es?",
      description: "Mira el dibujo y gira la tarjeta.",
      vocab: [
        ["grande", "mare", "big"], ["pequeño / pequeña", "mic / mică", "small"], ["nuevo / nueva", "nou / nouă", "new"],
        ["viejo / vieja", "vechi / veche", "old"], ["bonito / bonita", "frumos / frumoasă", "pretty"], ["feo / fea", "urât / urâtă", "ugly"],
      ],
      rows: [[flip("grande", "La maleta es grande."), flip("nuevo", "El coche es nuevo."), flip("bonito", "La casa es bonita.")], [flip("pequeno", "La maleta es pequeña."), flip("viejo", "El coche es viejo."), flip("feo", "La casa es fea.")]],
    },
    {
      key: "contrario",
      title: "Grande y pequeño",
      description: "Une el adjetivo con su contrario.",
      vocab: [["el contrario", "opusul", "opposite"]],
      rows: [
        [blue("grande"), blue("nuevo"), blue("bonito"), blue("blanco")],
        [slate("viejo"), slate("negro"), slate("pequeño"), slate("feo")],
        [match({ pairs: [["grande", "pequeño"], ["nuevo", "viejo"], ["bonito", "feo"], ["blanco", "negro"]], explanation: "¡Muy bien! Grande no es pequeño y nuevo no es viejo." })],
      ],
    },
    {
      key: "cuatro-grupos",
      title: "¿El, la, los o las?",
      description: "Pon cada adjetivo en su grupo.",
      rows: [
        [group([["### El coche…"], [pic("coche-azul")]], { id: "g-el" }), group([["### La casa…"], [pic("casa-blanco")]], { id: "g-la" }), group([["### Los coches…"], [pic("coches-azul")]], { id: "g-los" }), group([["### Las casas…"], [pic("casas-blanco")]], { id: "g-las" })],
        [blue("bonitas"), blue("nuevo"), blue("pequeños"), blue("vieja")],
        [blue("fea"), blue("viejos"), blue("pequeñas"), blue("bonito")],
        [
          classify({
            categories: [["g-el", "nuevo", "bonito"], ["g-la", "vieja", "fea"], ["g-los", "pequeños", "viejos"], ["g-las", "bonitas", "pequeñas"]],
            explanation: "El: -o. La: -a. Los: -os. Las: -as. ¡Perfecto!",
          }),
        ],
      ],
    },
    {
      key: "elige-forma",
      title: "Mira y elige",
      description: "¿Qué frase es correcta?",
      rows: [
        [pic("casas-amarillo")],
        ...choice("Las casas son…", ["amarilla.", "amarillos.", "*amarillas."], "«Las casas» es femenino plural: amarillas."),
        [pic("coches-negro")],
        ...choice("Los coches son…", ["*negros.", "negras.", "negro."], "«Los coches» es masculino plural: negros."),
        [pic("puertas-verde")],
        ...choice("Las puertas son…", ["verdas.", "*verdes.", "verde."], "Verde + s: las puertas verdes."),
        [pic("maletas-gris")],
        ...choice("Las maletas son…", ["*grises.", "gris.", "grisas."], "Gris termina en consonante: grises."),
      ],
    },
    {
      key: "forma-plural",
      title: "Uno → tres",
      description: "Une el singular con el plural.",
      vocab: [["el singular / el plural", "singularul / pluralul", "singular / plural"]],
      rows: [
        [
          group([[blue("la maleta marrón")], [blue("el coche azul")], [blue("la casa grande")], [blue("el coche nuevo")], [blue("la puerta fea")]]),
          group([[slate("los coches nuevos")], [slate("las casas grandes")], [slate("las maletas marrones")], [slate("las puertas feas")], [slate("los coches azules")]]),
        ],
        [
          match({
            pairs: [["la maleta marrón", "las maletas marrones"], ["el coche azul", "los coches azules"], ["la casa grande", "las casas grandes"], ["el coche nuevo", "los coches nuevos"], ["la puerta fea", "las puertas feas"]],
            explanation: "Vocal + s: grandes. Consonante + es: azules, marrones (¡sin tilde!).",
          }),
        ],
      ],
    },
    {
      key: "arrastra-adjetivo",
      title: "La palabra que falta",
      description: "Mira el dibujo y arrastra la palabra.",
      rows: [
        [gap("maleta-morado", "la maleta ___", "d-1"), gap("maletas-morado", "las maletas ___", "d-2"), gap("coche-negro", "el coche ___", "d-3")],
        [gap("coches-rojo", "los coches ___", "d-4"), gap("puertas-azul", "las puertas ___", "d-5"), gap("casa-verde", "la casa ___", "d-6")],
        [group([[blue("azules"), blue("morada"), blue("rojos"), blue("verde")], [blue("negro"), blue("moradas"), blue("rojas"), blue("azul")]])],
        [
          drag({
            items: ["azules", "morada", "rojos", "verde", "negro", "moradas", "rojas", "azul"],
            targets: [["d-1", "morada"], ["d-2", "moradas"], ["d-3", "negro"], ["d-4", "rojos"], ["d-5", "azules"], ["d-6", "verde"]],
            explanation: "¡Genial! El color cambia con la cosa: la maleta morada, las maletas moradas.",
          }),
        ],
      ],
    },
    {
      key: "ordena-frase",
      title: "Ordena la frase",
      description: "Primero la cosa, después el color.",
      rows: [
        [pic("coche-rojo")],
        [4, 2, 0, 5, 1, 3].map((i) => blue(ONE[i], { id: `s1-${i}` })),
        [sort({ items: ONE.map((_, i) => `s1-${i}`), explanation: "El coche rojo es de Martin: primero «coche», después «rojo»." })],
        [pic("maletas-negro")],
        [3, 5, 1, 0, 4, 2].map((i) => blue(TWO[i], { id: `s2-${i}` })),
        [sort({ items: TWO.map((_, i) => `s2-${i}`), explanation: "Las maletas negras son de Paula. ¡Muy bien!" })],
      ],
    },
    {
      key: "pueblo-blanco",
      title: "Un viaje al sur de España",
      description: "Lee el texto de Paula. ¿Verdad o mentira?",
      vocab: [
        ["el pueblo", "satul / orășelul", "village"], ["el sur", "sudul", "south"], ["la flor / las flores", "floarea / florile", "flower / flowers"], ["el mar", "marea", "sea"],
        ["verdad / mentira", "adevărat / fals", "true / false"],
      ],
      rows: [
        [VILLAGE, "### Frigiliana, España\n¡Hola! Estoy en Frigiliana, en el sur de España.\nEl pueblo es **pequeño** y muy **bonito**.\nLas casas son **blancas**. Las puertas son **azules**.\nLas flores son **rojas** y el mar es **azul**."],
        ...choice("El pueblo es grande.", ["Verdad", "*Mentira"], "Mentira: el pueblo es pequeño."),
        ...choice("Las casas son blancas.", ["*Verdad", "Mentira"], "Verdad: es un pueblo blanco."),
        ...choice("Las puertas son rojas.", ["Verdad", "*Mentira"], "Mentira: las puertas son azules. Las flores son rojas."),
        ...choice("El pueblo es bonito.", ["*Verdad", "Mentira"], "Verdad: ¡es muy bonito!"),
      ],
    },
    {
      key: "escribe-adjetivo",
      title: "Escribe el adjetivo",
      description: "Mira el dibujo y escribe el color.",
      rows: [
        [gap("casas-blanco", "Las casas son…", "w-1"), gap("coches-azul", "Los coches son…", "w-2"), gap("maleta-marron", "La maleta es…", "w-3")],
        [gap("coches-verde", "Los coches son…", "w-4"), gap("maletas-morado", "Las maletas son…", "w-5"), gap("puerta-blanco", "La puerta es…", "w-6")],
        [blanks({ blanks: [["w-1", "blancas"], ["w-2", "azules"], ["w-3", "marrón"], ["w-4", "verdes"], ["w-5", "moradas"], ["w-6", "blanca"]], explanation: "¡Muy bien! Una puerta blanca, tres casas blancas." })],
      ],
    },
    {
      key: "errores-adjetivo",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [adj("bonito"), adj("viejo"), pic("coches-negro"), pic("maletas-gris")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["La casa es bonito.", "El coche es viejo.", "Los coches negro son nuevos.", "Las maletas son grises.", "La roja maleta es de Paula.", "Las casas son grandes."],
            errors: { "La casa es bonito.": "La casa es bonita.", "Los coches negro son nuevos.": "Los coches negros son nuevos.", "La roja maleta es de Paula.": "La maleta roja es de Paula." },
            explanation: "La casa bonita, los coches negros y la maleta roja (primero la cosa, después el color).",
          }),
        ],
        [slate("La casa es bonito."), slate("El coche es viejo.")],
        [slate("Los coches negro son nuevos."), slate("Las maletas son grises.")],
        [slate("La roja maleta es de Paula."), slate("Las casas son grandes.")],
      ],
    },
  ],
};

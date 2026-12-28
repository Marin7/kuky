// A1 · Unidad 7 (Hace buen tiempo) · Lección 1: Las estaciones del año — Primavera, verano, otoño e invierno.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text never says the answer.
const ALT = {
  "estacion-primavera": "Un árbol rosa, flores y sol", "estacion-verano": "Un árbol verde con fruta y mucho sol", "estacion-otono": "Un árbol naranja y hojas en el aire", "estacion-invierno": "Un árbol sin hojas, nieve y un muñeco de nieve",
  "estaciones-ano": "Las cuatro estaciones con sus meses", "cosa-flor": "Una planta rosa y amarilla", "cosa-hoja": "Una parte del árbol, de color naranja", "cosa-muneco": "Un hombre de nieve con sombrero y bufanda", "cosa-playa": "Mar, arena y sol",
  "lleva-abrigo-bufanda": "Martin con ropa de invierno", "lleva-camiseta-gorra": "Martin con ropa de verano", "ocio-fotos": "Paula con una cámara en la montaña", "verbo-nadar": "Un hombre en el agua del mar",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });
// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];
const SEASONS = [["la primavera", "primăvara", "spring"], ["el verano", "vara", "summer"], ["el otoño", "toamna", "autumn"], ["el invierno", "iarna", "winter"]];

export default {
  lesson: "7cbe1ba9-f603-4edf-9cc5-9b098057ce07",
  pages: [
    {
      key: "cuatro-estaciones",
      title: "Las cuatro estaciones",
      description: "",
      slide: true,
      vocab: [["la estación", "anotimpul (și: gara)", "the season (also: the station)"], ["el año", "anul", "the year"], ["el mes / los meses", "luna / lunile", "the month / the months"], ...SEASONS],
      rows: [[pic("estaciones-ano"), "### El año\nEl año tiene **cuatro** estaciones y **doce** meses.\n### ¿Cuándo?\n**En** verano. **En** julio."]],
    },
    {
      key: "tarjetas",
      title: "¿Qué estación es?",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: SEASONS,
      rows: [
        [flip("estacion-primavera", "¿Qué estación es?", "la primavera"), flip("estacion-verano", "¿Qué estación es?", "el verano")],
        [flip("estacion-otono", "¿Qué estación es?", "el otoño"), flip("estacion-invierno", "¿Qué estación es?", "el invierno")],
      ],
    },
    {
      key: "cosas",
      title: "Cosas de cada estación",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["la flor / las flores", "floarea / florile", "the flower / the flowers"], ["la hoja / las hojas", "frunza / frunzele", "the leaf / the leaves"], ["el muñeco de nieve", "omul de zăpadă", "the snowman"], ["la playa", "plaja", "the beach"], ["el árbol", "copacul", "the tree"]],
      rows: [
        [flip("cosa-flor", "Primavera", "la flor"), flip("cosa-playa", "Verano", "la playa")],
        [flip("cosa-hoja", "Otoño", "la hoja"), flip("cosa-muneco", "Invierno", "el muñeco de nieve")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["estacion-otono", "cosa-flor", "estacion-verano", "cosa-muneco"].map(pic),
        ["estacion-primavera", "cosa-hoja", "estacion-invierno"].map(pic),
        ["el invierno", "la hoja", "la primavera", "el otoño"].map((w) => word(w)),
        ["el muñeco de nieve", "el verano", "la flor"].map((w) => word(w)),
        [match({
          pairs: [["estacion-otono", "el otoño"], ["cosa-flor", "la flor"], ["estacion-verano", "el verano"], ["cosa-muneco", "el muñeco de nieve"], ["estacion-primavera", "la primavera"], ["cosa-hoja", "la hoja"], ["estacion-invierno", "el invierno"]],
          explanation: "¡Muy bien! Solo «la primavera» es femenina: el verano, el otoño, el invierno.",
        })],
      ],
    },
    {
      key: "meses-en-orden",
      title: "Los meses en orden",
      description: "Pon los meses en orden, de enero a diciembre.",
      vocab: [["enero", "ianuarie", "January"], ["febrero", "februarie", "February"], ["marzo", "martie", "March"], ["abril", "aprilie", "April"], ["mayo", "mai", "May"], ["junio", "iunie", "June"], ["julio", "iulie", "July"], ["agosto", "august", "August"], ["septiembre", "septembrie", "September"], ["octubre", "octombrie", "October"], ["noviembre", "noiembrie", "November"], ["diciembre", "decembrie", "December"]],
      rows: [
        ["### De enero a junio"],
        ["abril", "enero", "junio", "marzo", "febrero", "mayo"].map((w) => word(w)),
        [sort({ items: ["enero", "febrero", "marzo", "abril", "mayo", "junio"], explanation: "¡Genial! En español, los meses se escriben con letra pequeña: enero, febrero…" })],
        ["### De julio a diciembre"],
        ["octubre", "julio", "diciembre", "septiembre", "agosto", "noviembre"].map((w) => word(w, { color: "green" })),
        [sort({ items: ["julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], explanation: "¡Perfecto! Diciembre es el último mes del año." })],
      ],
    },
    {
      key: "mes-y-estacion",
      title: "¿En qué estación?",
      description: "Arrastra cada mes a su estación.",
      rows: [
        [["primavera", "Primavera"], ["verano", "Verano"], ["otono", "Otoño"], ["invierno", "Invierno"]].map(([k, t]) => group([[`### ${t}`], [pic(`estacion-${k}`)]], { id: `g-${k}` })),
        ["enero", "agosto", "abril", "octubre"].map((w) => word(w)),
        ["julio", "febrero", "noviembre", "mayo"].map((w) => word(w)),
        [classify({
          categories: [["g-primavera", "abril", "mayo"], ["g-verano", "julio", "agosto"], ["g-otono", "octubre", "noviembre"], ["g-invierno", "enero", "febrero"]],
          explanation: "Abril y mayo: flores. Julio y agosto: playa. Octubre y noviembre: hojas. Enero y febrero: nieve.",
        })],
      ],
    },
    {
      key: "que-mes-falta",
      title: "¿Qué mes falta?",
      description: "Arrastra el mes a su lugar.",
      rows: [
        [box("enero – ___ – marzo"), box("abril – ___ – junio")],
        [box("julio – ___ – septiembre"), box("octubre – ___ – diciembre")],
        [group([["noviembre", "febrero", "junio"].map((w) => word(w)), ["agosto", "mayo", "enero"].map((w) => word(w))])],
        [drag({
          items: ["noviembre", "febrero", "junio", "agosto", "mayo", "enero"],
          targets: [["enero – ___ – marzo", "febrero"], ["abril – ___ – junio", "mayo"], ["julio – ___ – septiembre", "agosto"], ["octubre – ___ – diciembre", "noviembre"]],
          explanation: "¡Muy bien! Febrero es el mes más corto: tiene 28 días.",
        })],
      ],
      vocab: [["corto / corta", "scurt / scurtă", "short"]],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "¿Cuándo es?",
      rows: [
        ...askRow([
          ["q1", [[pic("verbo-nadar")], ["Me gusta nadar en el mar…"]], ["en verano", "en invierno", "en enero"], [1, 0, 2], "En verano hace calor: ¡a la playa!"],
          ["q2", [[pic("lleva-abrigo-bufanda")], ["Martin lleva abrigo…"]], ["en invierno", "en verano", "en agosto"], [2, 1, 0], "Abrigo y bufanda: hace frío, es invierno."],
        ]),
        ...askRow([
          ["q3", [[pic("cosa-hoja")], ["Hay muchas hojas en la calle…"]], ["en otoño", "en primavera", "en julio"], [0, 2, 1], "En otoño, los árboles no tienen hojas: están en la calle."],
          ["q4", [[pic("cosa-flor")], ["Hay muchas flores…"]], ["en primavera", "en diciembre", "en invierno"], [1, 2, 0], "En abril y en mayo hay muchas flores."],
        ]),
      ],
      vocab: [["la calle", "strada", "the street"], ["en verano", "vara (când?)", "in summer"]],
    },
    {
      key: "verdad-o-mentira",
      title: "¿Verdad o mentira?",
      description: "Arrastra cada frase a su grupo.",
      vocab: [["la verdad", "adevărul", "the truth"], ["la mentira", "minciuna", "the lie"]],
      rows: [
        [group([["### Verdad"]], { id: "g-si" }), group([["### Mentira"]], { id: "g-no" })],
        ["El año tiene doce meses.", "Agosto es en invierno."].map(slate),
        ["Diciembre es el último mes.", "El año tiene tres estaciones."].map(slate),
        ["En España, julio es en verano.", "Después de marzo es mayo."].map(slate),
        [classify({
          categories: [["g-si", "El año tiene doce meses.", "Diciembre es el último mes.", "En España, julio es en verano."], ["g-no", "Agosto es en invierno.", "El año tiene tres estaciones.", "Después de marzo es mayo."]],
          explanation: "Agosto es en verano, el año tiene cuatro estaciones y después de marzo es abril. ¡Atención! En Argentina, julio es en invierno.",
        })],
      ],
    },
    {
      key: "que-estacion-te-gusta",
      title: "¿Qué estación te gusta?",
      description: "Ordena la conversación de Paula y Martin.",
      rows: [
        [img("paula", "Paula"), img("martin", "Martin")],
        ["— ¡Me gusta el verano! ¡Y la playa!"].map(slate),
        ["— Martin, ¿qué estación te gusta?"].map(slate),
        ["— Porque me gusta la nieve. ¿Y a ti?"].map(slate),
        ["— Me gusta el invierno."].map(slate),
        ["— ¿Por qué?"].map(slate),
        [sort({
          items: ["— Martin, ¿qué estación te gusta?", "— Me gusta el invierno.", "— ¿Por qué?", "— Porque me gusta la nieve. ¿Y a ti?", "— ¡Me gusta el verano! ¡Y la playa!"],
          explanation: "¡Muy bien! Pregunta: ¿por qué? Respuesta: porque… ¿Y a ti? ¿Qué estación te gusta?",
        })],
      ],
      vocab: [["¿Por qué?", "De ce?", "Why?"], ["porque", "pentru că", "because"], ["¿Y a ti?", "Dar ție?", "And you?"]],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe.",
      rows: [
        [["primavera", "la p…"], ["verano", "el v…"], ["otono", "el o…"], ["invierno", "el i…"]].map(([k, t]) => group([[pic(`estacion-${k}`)], [box(t, { id: `w-${k}` })]])),
        [box("Primer mes del año: e…", { id: "w-enero" }), box("Último mes del año: d…", { id: "w-diciembre" })],
        [blanks({
          blanks: [["w-primavera", "primavera", "la primavera"], ["w-verano", "verano", "el verano"], ["w-otono", "otoño", "el otoño"], ["w-invierno", "invierno", "el invierno"], ["w-enero", "enero"], ["w-diciembre", "diciembre"]],
          explanation: "¡Perfecto! Otoño se escribe con «ñ», como año y España.",
        })],
      ],
      vocab: [["primero / primer", "primul", "first"], ["último / última", "ultimul / ultima", "last"]],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("estaciones-ano")],
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Me gusta la primavera", "La verano es en julio", "En invierno hay nieve", "Enero es el dos mes", "En otoño hay hojas", "El año tiene doce mes"],
          errors: { "La verano es en julio": "El verano es en julio", "Enero es el dos mes": "Enero es el primer mes", "El año tiene doce mes": "El año tiene doce meses" },
          explanation: "El verano, el primer mes y doce meses. ¡Muy bien!",
        })],
        ["Me gusta la primavera", "La verano es en julio"].map(slate),
        ["En invierno hay nieve", "Enero es el dos mes"].map(slate),
        ["En otoño hay hojas", "El año tiene doce mes"].map(slate),
      ],
    },
  ],
};

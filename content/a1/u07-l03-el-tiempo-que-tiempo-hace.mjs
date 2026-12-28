// A1 · Unidad 7 (Hace buen tiempo) · Lección 3: El tiempo: ¿Qué tiempo hace? — Hace sol, llueve, nieva: hablar del tiempo.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text never says the weather phrase.
const ALT = {
  "tiempo-sol": "Paula con gafas de sol y Chica; cielo azul", "tiempo-nublado": "Paula en la calle; cielo gris con nubes", "tiempo-lluvia": "Martin con un paraguas; agua en la calle", "tiempo-nieve": "Paula y un muñeco de nieve; todo es blanco",
  "tiempo-viento": "La gorra de Martin y las hojas, en el aire", "tiempo-tormenta": "Cielo negro con rayos y agua", "tiempo-niebla": "Martin y dos casas detrás de una nube blanca",
  "tiempo-calor": "Paula y Martin en la playa, con gafas de sol", "tiempo-frio": "Paula y Martin en la montaña, con abrigo y bufanda",
  "tiempo-mapa": "Mapa de España. A Coruña: aire. Bilbao: agua. Barcelona: nubes. Madrid: cielo azul. Sevilla: rayos. Sierra Nevada: todo blanco",
  "termometro-35": "Un termómetro: 35 grados", "termometro-20": "Un termómetro: 20 grados", "termometro-5": "Un termómetro: 5 grados", "termometro-menos-5": "Un termómetro: 5 grados bajo cero",
  "ropa-gafas-de-sol": "Una cosa roja y negra para los ojos", "ropa-abrigo": "Ropa marrón, larga, para el invierno",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (x, back) => card({ img: `tiempo-${x}`, alt: ALT[`tiempo-${x}`], label: "¿Qué tiempo hace?" }, back, { color: "blue" });
// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "5a5e3fad-3954-4543-a074-ec3fe01884ed",
  pages: [
    {
      key: "que-tiempo-hace",
      title: "¿Qué tiempo hace?",
      description: "",
      slide: true,
      vocab: [["el tiempo", "vremea (și: timpul)", "the weather (also: time)"], ["¿Qué tiempo hace?", "Cum e vremea?", "What's the weather like?"], ["Hace sol", "E soare", "It's sunny"], ["Llueve", "Plouă", "It's raining"], ["Hace viento", "Bate vântul", "It's windy"]],
      rows: [[
        group([[pic("tiempo-sol")], ["### Hace sol\n¡Hace buen tiempo!"]]),
        group([[pic("tiempo-lluvia")], ["### Llueve\nMartin lleva paraguas."]]),
        group([[pic("tiempo-viento")], ["### Hace viento\n¡La gorra!"]]),
      ]],
    },
    {
      key: "tarjetas",
      title: "Sol, lluvia, nieve…",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["Hace sol", "E soare", "It's sunny"], ["Hace calor", "E cald", "It's hot"], ["Hace frío", "E frig", "It's cold"], ["Hace viento", "Bate vântul", "It's windy"], ["Llueve", "Plouă", "It rains"], ["Nieva", "Ninge", "It snows"], ["Está nublado", "E înnorat", "It's cloudy"], ["Hay niebla", "E ceață", "It's foggy"], ["Hay tormenta", "E furtună", "There's a storm"]],
      rows: [
        [flip("sol", "Hace sol."), flip("calor", "Hace calor."), flip("frio", "Hace frío.")],
        [flip("viento", "Hace viento."), flip("lluvia", "Llueve."), flip("nieve", "Nieva.")],
        [flip("nublado", "Está nublado."), flip("niebla", "Hay niebla."), flip("tormenta", "Hay tormenta.")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la frase",
      description: "Haz clic en un dibujo y después en su frase.",
      rows: [
        ["nieve", "viento", "tormenta", "sol"].map((x) => pic(`tiempo-${x}`)),
        ["niebla", "lluvia", "nublado"].map((x) => pic(`tiempo-${x}`)),
        ["Llueve.", "Está nublado.", "Hace viento.", "Nieva."].map((w) => word(w)),
        ["Hay niebla.", "Hace sol.", "Hay tormenta."].map((w) => word(w)),
        [match({
          pairs: [["tiempo-nieve", "Nieva."], ["tiempo-viento", "Hace viento."], ["tiempo-tormenta", "Hay tormenta."], ["tiempo-sol", "Hace sol."], ["tiempo-niebla", "Hay niebla."], ["tiempo-lluvia", "Llueve."], ["tiempo-nublado", "Está nublado."]],
          explanation: "¡Muy bien! Llueve: hay agua. Nieva: todo es blanco.",
        })],
      ],
    },
    {
      key: "hace-hay-esta",
      title: "¿Hace, hay o está?",
      description: "Arrastra cada palabra a su verbo.",
      vocab: [["el sol", "soarele", "the sun"], ["el calor", "căldura", "the heat"], ["el frío", "frigul", "the cold"], ["el viento", "vântul", "the wind"], ["la niebla", "ceața", "the fog"], ["la tormenta", "furtuna", "the storm"], ["la nube / las nubes", "norul / norii", "the cloud / the clouds"]],
      rows: [
        [group([["### Hace…"]], { id: "g-hace" }), group([["### Hay…"]], { id: "g-hay" }), group([["### Está…"]], { id: "g-esta" })],
        ["sol", "niebla", "nublado", "calor"].map((w) => word(w)),
        ["tormenta", "viento", "nubes", "frío"].map((w) => word(w)),
        [classify({
          categories: [["g-hace", "sol", "calor", "viento", "frío"], ["g-hay", "niebla", "tormenta", "nubes"], ["g-esta", "nublado"]],
          explanation: "Hace sol, calor, frío, viento. Hay niebla, tormenta, nubes. Está nublado.",
        })],
      ],
    },
    {
      key: "bueno-o-malo",
      title: "¿Buen tiempo o mal tiempo?",
      description: "Arrastra cada frase a su grupo.",
      vocab: [["Hace buen tiempo", "E vreme frumoasă", "The weather is nice"], ["Hace mal tiempo", "E vreme urâtă", "The weather is bad"]],
      rows: [
        [group([["### Hace buen tiempo"], [pic("tiempo-sol")]], { id: "g-bueno" }), group([["### Hace mal tiempo"], [pic("tiempo-tormenta")]], { id: "g-malo" })],
        ["Hace sol y no hace viento.", "Llueve mucho."].map(slate),
        ["Hay tormenta.", "No hay nubes en el cielo."].map(slate),
        ["Estamos a 23 grados.", "Hace mucho frío y mucho viento."].map(slate),
        [classify({
          categories: [["g-bueno", "Hace sol y no hace viento.", "No hay nubes en el cielo.", "Estamos a 23 grados."], ["g-malo", "Llueve mucho.", "Hay tormenta.", "Hace mucho frío y mucho viento."]],
          explanation: "Buen tiempo: ¡a pasear! Mal tiempo: ¡en casa con Chica!",
        })],
      ],
    },
    {
      key: "la-temperatura",
      title: "¿A cuántos grados estamos?",
      description: "Mira el termómetro y escribe el número.",
      vocab: [["el grado", "gradul", "the degree"], ["Estamos a 20 grados", "Sunt 20 de grade", "It's 20 degrees"], ["bajo cero", "sub zero", "below zero"], ["la temperatura", "temperatura", "the temperature"]],
      rows: [
        [
          group([[pic("termometro-35")], [box("Hace mucho calor. Estamos a ___ grados.")]]),
          group([[pic("termometro-20")], [box("Hace buen tiempo. Estamos a ___ grados.")]]),
        ],
        [
          group([[pic("termometro-5")], [box("Hace frío. Estamos a ___ grados.")]]),
          group([[pic("termometro-menos-5")], [box("¡Qué frío! Estamos a ___ grados bajo cero.")]]),
        ],
        [blanks({
          blanks: [["Hace mucho calor. Estamos a ___ grados.", "35", "treinta y cinco"], ["Hace buen tiempo. Estamos a ___ grados.", "20", "veinte"], ["Hace frío. Estamos a ___ grados.", "5", "cinco"], ["¡Qué frío! Estamos a ___ grados bajo cero.", "5", "cinco"]],
          explanation: "¡Perfecto! −5° es «cinco grados bajo cero».",
        })],
      ],
    },
    {
      key: "el-mapa",
      title: "El tiempo en España",
      description: "Mira el mapa y arrastra el tiempo a su ciudad.",
      rows: [
        [pic("tiempo-mapa")],
        [box("En Madrid…"), box("En Bilbao…"), box("En Barcelona…")],
        [box("En Sevilla…"), box("En A Coruña…"), box("En Sierra Nevada…")],
        [group([["está nublado", "hace sol", "nieva"].map((w) => word(w)), ["hace viento", "llueve", "hay tormenta"].map((w) => word(w))])],
        [drag({
          items: ["está nublado", "hace sol", "nieva", "hace viento", "llueve", "hay tormenta"],
          targets: [["En Madrid…", "hace sol"], ["En Bilbao…", "llueve"], ["En Barcelona…", "está nublado"], ["En Sevilla…", "hay tormenta"], ["En A Coruña…", "hace viento"], ["En Sierra Nevada…", "nieva"]],
          explanation: "¡Genial! Hoy, el buen tiempo está en Madrid.",
        })],
      ],
      vocab: [["el mapa", "harta", "the map"], ["la montaña", "muntele", "the mountain"]],
    },
    {
      key: "que-llevas",
      title: "¿Qué llevas?",
      description: "Mira el tiempo y elige.",
      vocab: [["el paraguas", "umbrela", "the umbrella"], ["la bufanda", "fularul", "the scarf"], ["las gafas de sol", "ochelarii de soare", "the sunglasses"]],
      rows: askRow([
        ["q1", [[pic("tiempo-lluvia")], ["Llueve. Llevo…"]], ["el paraguas", "el bañador", "las gafas de sol"], [1, 0, 2], "Llueve: ¡el paraguas, por favor!"],
        ["q2", [[pic("tiempo-nieve")], ["Nieva. Llevo…"]], ["abrigo y bufanda", "camiseta y gorra", "falda y bañador"], [2, 1, 0], "Nieva y hace frío: abrigo y bufanda."],
        ["q3", [[pic("tiempo-calor")], ["Hace calor. Llevo…"]], ["gafas de sol", "jersey y bufanda", "paraguas"], [1, 2, 0], "En la playa, con sol: gafas de sol."],
      ]),
    },
    {
      key: "tiempo-y-estaciones",
      title: "El tiempo y las estaciones",
      description: "Une las dos partes de la frase.",
      rows: [
        ["En verano,", "En invierno,", "En otoño,", "En primavera,"].map((w) => word(w)),
        ["llueve y hay hojas en la calle.", "hace buen tiempo y hay flores."].map((w) => word(w, { color: "green" })),
        ["hace mucho calor.", "hace frío y nieva."].map((w) => word(w, { color: "green" })),
        [match({
          pairs: [["En verano,", "hace mucho calor."], ["En invierno,", "hace frío y nieva."], ["En otoño,", "llueve y hay hojas en la calle."], ["En primavera,", "hace buen tiempo y hay flores."]],
          explanation: "¡Muy bien! ¿Y qué tiempo hace hoy en tu ciudad?",
        })],
      ],
    },
    {
      key: "esta-lloviendo",
      title: "¡Está lloviendo!",
      description: "¿Ahora? Está lloviendo, está nevando. Mira y elige.",
      vocab: [["Está lloviendo", "Plouă (acum)", "It is raining"], ["Está nevando", "Ninge (acum)", "It is snowing"], ["llover (ue)", "a ploua", "to rain"], ["nevar (ie)", "a ninge", "to snow"], ["normalmente", "de obicei", "normally"]],
      rows: [
        ...askRow([
          ["e1", [[pic("tiempo-lluvia")], ["¿Qué tiempo hace ahora?"]], ["Está lloviendo.", "Está nevando.", "Está haciendo sol."], [1, 0, 2], "Llover → está lloviendo."],
          ["e2", [[pic("tiempo-nieve")], ["¿Qué tiempo hace ahora?"]], ["Está nevando.", "Está lloviendo.", "Está nublando."], [1, 2, 0], "Nevar → está nevando."],
        ]),
        ...askRow([
          ["e3", [["### Normalmente, en Bilbao…"]], ["llueve mucho.", "está lloviendo ahora."], [1, 0], "Normalmente: llueve. Ahora: está lloviendo."],
          ["e4", [["### ¡Mira por la ventana!"]], ["¡Está nevando!", "¡Nieva en invierno!"], [0, 1], "Es ahora: está nevando."],
        ]),
      ],
    },
    {
      key: "por-telefono",
      title: "¿Qué tiempo hace ahí?",
      description: "Paula está en Bilbao y Martin está en Madrid. Ordena la conversación.",
      rows: [
        ["— Está lloviendo y hace frío. ¿Y ahí?"].map(slate),
        ["— Paula, ¿qué tiempo hace en Bilbao?"].map(slate),
        ["— ¡Adiós! ¡Y lleva el paraguas!"].map(slate),
        ["— ¿Aquí, en Madrid? ¡Hace sol!"].map(slate),
        ["— ¡Qué bien! ¡Adiós, Martin!"].map(slate),
        [sort({
          items: ["— Paula, ¿qué tiempo hace en Bilbao?", "— Está lloviendo y hace frío. ¿Y ahí?", "— ¿Aquí, en Madrid? ¡Hace sol!", "— ¡Qué bien! ¡Adiós, Martin!", "— ¡Adiós! ¡Y lleva el paraguas!"],
          explanation: "¡Genial! En Bilbao está lloviendo: Paula lleva el paraguas.",
        })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe.",
      rows: [
        [["sol", "Hace ___."], ["viento", "Hace ___."], ["nublado", "Está ___."]].map(([x, t]) => group([[pic(`tiempo-${x}`)], [box(t, { id: `w-${x}` })]])),
        [["niebla", "Hay ___."], ["frio", "Hace ___."], ["lluvia", "Ll___."]].map(([x, t]) => group([[pic(`tiempo-${x}`)], [box(t, { id: `w-${x}` })]])),
        [blanks({
          blanks: [["w-sol", "sol", "Hace sol"], ["w-viento", "viento", "Hace viento"], ["w-nublado", "nublado", "Está nublado"], ["w-niebla", "niebla", "Hay niebla"], ["w-frio", "frío", "Hace frío"], ["w-lluvia", "llueve", "ueve"]],
          explanation: "¡Muy bien! «Frío» tiene acento.",
        })],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira el mapa y lee las frases.",
      rows: [
        [pic("tiempo-mapa")],
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["En Madrid hace sol", "En Bilbao hace lluvia", "En Barcelona está nublado", "En A Coruña es viento", "En Sevilla hay tormenta", "En Sierra Nevada está frío"],
          errors: { "En Bilbao hace lluvia": "En Bilbao llueve", "En A Coruña es viento": "En A Coruña hace viento", "En Sierra Nevada está frío": "En Sierra Nevada hace frío" },
          explanation: "Llueve, hace viento y hace frío.",
        })],
        ["En Madrid hace sol", "En Bilbao hace lluvia"].map(slate),
        ["En Barcelona está nublado", "En A Coruña es viento"].map(slate),
        ["En Sevilla hay tormenta", "En Sierra Nevada está frío"].map(slate),
      ],
    },
  ],
};

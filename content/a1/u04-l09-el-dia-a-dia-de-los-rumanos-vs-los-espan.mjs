// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 9: El día a día de los rumanos vs. los españoles — Comparamos un día normal en Rumanía y en España.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "gente-rumanos": "Tres personas y una bandera azul, amarilla y roja", "gente-espanoles": "Tres personas y una bandera roja y amarilla",
  "dia-rumania": "Bandera azul, amarilla y roja. Café: 7:30. Sopa: 13:00. Plato: 19:00. Cama: 23:00", "dia-espana": "Bandera roja y amarilla. Café: 8:00. Sopa: 14:30. Plato: 21:30. Cama: 24:00",
  "hora-dos-paises": "Dos relojes. Bandera roja y amarilla: 14:00. Bandera azul, amarilla y roja: 15:00",
  "comida-sopa": "Un plato caliente con verduras", "comida-tapas": "Tres platos pequeños con comida", "zapatos-puerta": "Zapatos al lado de la puerta",
  "bandera-rumania": "Una bandera azul, amarilla y roja", "bandera-espana": "Una bandera roja y amarilla",
};
const pic = (name, o) => img(name, ALT[name], o);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "amber" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "2126e1bf-7952-49ee-b4e8-69c732c0aac9",
  pages: [
    {
      key: "dos-paises",
      title: "Dos países, dos horarios",
      description: "",
      slide: true,
      vocab: [["los rumanos", "românii", "Romanians"], ["los españoles", "spaniolii", "Spanish people"], ["cenan", "iau cina", "they have dinner"], ["el día a día", "viața de zi cu zi", "everyday life"], ["normalmente", "de obicei", "usually"]],
      rows: [[
        group([[pic("gente-rumanos")], ["### Los rumanos\nNormalmente **cenan** a las siete."]]),
        group([[pic("gente-espanoles")], ["### Los españoles\nNormalmente **cenan** a las nueve y media."]]),
      ]],
    },
    {
      key: "un-dia-normal",
      title: "Un día normal",
      description: "Mira las horas.",
      slide: true,
      vocab: [["temprano", "devreme", "early"], ["tarde", "târziu", "late"], ["más temprano", "mai devreme", "earlier"], ["más tarde", "mai târziu", "later"]],
      rows: [[
        group([[pic("dia-rumania")], ["### Rumanía\nComen y cenan **más temprano**."]]),
        group([[pic("dia-espana")], ["### España\nComen y cenan **más tarde**."]]),
      ]],
    },
    {
      key: "a-que-hora-paises",
      title: "¿A qué hora?",
      description: "Mira los dos días y elige.",
      rows: [
        [pic("dia-rumania"), pic("dia-espana")],
        ...askRow([
          ["h1", [["### ¿A qué hora comen los españoles?"]], ["a las dos y media", "a la una", "a las doce"], [1, 0, 2], "14:30: los españoles comen a las dos y media."],
          ["h2", [["### ¿A qué hora cenan los rumanos?"]], ["a las siete", "a las nueve y media", "a las once"], [1, 2, 0], "19:00: los rumanos cenan a las siete."],
          ["h3", [["### ¿A qué hora se acuestan los españoles?"]], ["a las doce", "a las once", "a las nueve"], [2, 0, 1], "24:00: se acuestan a las doce."],
        ]),
      ],
      vocab: [["se acuestan", "se culcă", "they go to bed"]],
    },
    {
      key: "rumania-o-espana",
      title: "¿Rumanía o España?",
      description: "Pon cada frase en su país.",
      rows: [
        [group([["### Rumanía"], [pic("bandera-rumania")]], { id: "g-ro" }), group([["### España"], [pic("bandera-espana")]], { id: "g-es" })],
        ["Comen a la una.", "Cenan a las nueve y media.", "Desayunan a las siete y media."].map((w) => word(w)),
        ["Comen a las dos y media.", "Cenan a las siete.", "Se acuestan a las doce."].map((w) => word(w)),
        [classify({ categories: [["g-ro", "Comen a la una.", "Desayunan a las siete y media.", "Cenan a las siete."], ["g-es", "Cenan a las nueve y media.", "Comen a las dos y media.", "Se acuestan a las doce."]], explanation: "¡Muy bien! En España, todo es un poco más tarde." })],
      ],
      vocab: [["todo", "totul", "everything"], ["un poco", "puțin", "a little"]],
    },
    {
      key: "tarjetas-paises",
      title: "Costumbres",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["la costumbre", "obiceiul", "custom, habit"], ["la sopa", "supa", "soup"], ["las tapas", "tapas (gustări mici)", "tapas (small dishes)"], ["los zapatos", "pantofii", "shoes"], ["En casa, sin zapatos", "În casă, fără pantofi", "At home, without shoes"], ["una hora más", "cu o oră mai mult", "one hour ahead"]],
      rows: [
        [flip("comida-sopa", "En Rumanía", "A menudo comen sopa."), flip("comida-tapas", "En España", "A menudo comen tapas con amigos.")],
        [flip("zapatos-puerta", "En Rumanía", "Normalmente, en casa, sin zapatos."), flip("hora-dos-paises", "¿Qué hora es?", "En Rumanía es una hora más.")],
      ],
    },
    {
      key: "una-hora-mas",
      title: "Una hora más",
      description: "En Rumanía es una hora más. Elige.",
      vocab: [["una hora menos", "cu o oră mai puțin", "one hour behind"]],
      rows: [
        [pic("hora-dos-paises")],
        ...askRow([
          ["t1", [["### En Madrid son las cinco. ¿Y en Bucarest?"]], ["Son las seis.", "Son las cuatro.", "Son las cinco."], [1, 2, 0], "Las cinco y una hora más: las seis."],
          ["t2", [["### En Bucarest son las diez. ¿Y en Madrid?"]], ["Son las nueve.", "Son las once.", "Son las diez."], [1, 0, 2], "En España es una hora menos: las nueve."],
          ["t3", [["### En Madrid son las doce. ¿Y en Bucarest?"]], ["Es la una.", "Son las once.", "Son las dos."], [2, 1, 0], "Las doce y una hora más: ¡es la una!"],
        ]),
      ],
    },
    {
      key: "ellos",
      title: "Ellos comen, ellos cenan",
      description: "Arrastra el verbo que falta.",
      vocab: [["comen", "mănâncă, iau prânzul", "they eat, they have lunch"], ["desayunan", "iau micul dejun", "they have breakfast"], ["trabajan", "lucrează", "they work"]],
      rows: [
        [
          group([[pic("gente-espanoles")], [box("Los españoles ___ a las 21:30.")], [box("Los españoles ___ a las 14:30.")]]),
          group([[pic("gente-rumanos")], [box("Los rumanos ___ café a las 7:30.")], [box("Los rumanos ___ a las 23:00.")]]),
        ],
        [group([["desayunan", "cenan"].map((w) => word(w)), ["se acuestan", "comen"].map((w) => word(w))])],
        [drag({ items: ["desayunan", "cenan", "se acuestan", "comen"], targets: [["Los españoles ___ a las 21:30.", "cenan"], ["Los españoles ___ a las 14:30.", "comen"], ["Los rumanos ___ café a las 7:30.", "desayunan"], ["Los rumanos ___ a las 23:00.", "se acuestan"]], explanation: "Ellos: cenan, comen, desayunan, se acuestan. Al final, -an o -en." })],
      ],
    },
    {
      key: "pero",
      title: "En España…, pero en Rumanía…",
      description: "Une las dos partes de la frase.",
      vocab: [["pero", "dar", "but"]],
      rows: [
        ...[
          ["En España cenan a las nueve y media,", "pero en Rumanía son las tres."],
          ["En España comen a las dos y media,", "pero en Rumanía cenan a las siete."],
          ["En España se acuestan a las doce,", "pero en Rumanía comen a la una."],
          ["En España son las dos,", "pero en Rumanía se acuestan a las once."],
        ].map(([a, b]) => [slate(a), word(b, { size: "LARGE" })]),
        [match({
          pairs: [["En España cenan a las nueve y media,", "pero en Rumanía cenan a las siete."], ["En España comen a las dos y media,", "pero en Rumanía comen a la una."], ["En España se acuestan a las doce,", "pero en Rumanía se acuestan a las once."], ["En España son las dos,", "pero en Rumanía son las tres."]],
          explanation: "¡Genial! «Pero» une dos ideas diferentes.",
        })],
      ],
    },
    {
      key: "paula-y-martin-en-madrid",
      title: "Paula y Martin en Madrid",
      description: "Pon las frases en orden.",
      vocab: [["tengo hambre", "mi-e foame", "I am hungry"], ["¡Qué tarde!", "Ce târziu!", "How late!"], ["aquí", "aici", "here"]],
      rows: [
        [img("cosa-ciudad", "Una ciudad grande")],
        [slate("¡Qué tarde! ¡Tengo hambre!")], [slate("Paula, son las siete. ¿Cenamos?")], [slate("A las nueve y media.")], [slate("¿A las siete? ¡Estamos en España!")], [slate("¿A qué hora cenan aquí?")],
        [sort({ items: ["Paula, son las siete. ¿Cenamos?", "¿A las siete? ¡Estamos en España!", "¿A qué hora cenan aquí?", "A las nueve y media.", "¡Qué tarde! ¡Tengo hambre!"], explanation: "¡Muy bien! Martin tiene horario de Rumanía. En España puedes comer tapas antes de cenar." })],
      ],
    },
    {
      key: "verdad-o-no",
      title: "¿Es verdad?",
      description: "Mira los dibujos y elige.",
      vocab: [["Es verdad", "Este adevărat", "It is true"], ["No es verdad", "Nu este adevărat", "It is not true"]],
      rows: [
        ...askRow([
          ["v1", [[pic("dia-espana")], ["Los españoles cenan muy temprano."]], ["No es verdad.", "Es verdad."], [1, 0], "Cenan a las nueve y media: es tarde."],
          ["v2", [[pic("dia-rumania")], ["Los rumanos comen a la una."]], ["Es verdad.", "No es verdad."], [0, 1], "13:00: es la una de la tarde."],
          ["v3", [[pic("hora-dos-paises")], ["En España y en Rumanía es la misma hora."]], ["No es verdad.", "Es verdad."], [1, 0], "En Rumanía es una hora más."],
        ]),
      ],
    },
    {
      key: "escribe-paises",
      title: "Escribe la palabra",
      description: "Mira y escribe lo que falta.",
      rows: [
        [["gente-rumanos", "Los r _ _ _ _ _ _"], ["gente-espanoles", "Los e _ _ _ _ _ _ _ _"], ["comida-sopa", "la s _ _ _"]].map(([k, l]) => group([[pic(k)], [box(l, { id: `w-${k}` })]])),
        [["dia-espana", "Los españoles cenan más t _ _ _ _."], ["dia-rumania", "Los rumanos cenan más t _ _ _ _ _ _ _."], ["comida-tapas", "las t _ _ _ _"]].map(([k, l]) => group([[pic(k)], [box(l, { id: `w-${k}` })]])),
        [blanks({ blanks: [["w-gente-rumanos", "rumanos"], ["w-gente-espanoles", "españoles"], ["w-comida-sopa", "sopa"], ["w-dia-espana", "tarde"], ["w-dia-rumania", "temprano"], ["w-comida-tapas", "tapas"]], explanation: "¡Perfecto! Tarde ↔ temprano. ¿Y tú? ¿A qué hora cenas?" })],
      ],
    },
    {
      key: "que-esta-mal-paises",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("dia-rumania"), pic("dia-espana")],
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Los españoles cenan tarde.", "Los rumanos cena a las siete.", "En España comen a las dos y media.", "En Rumanía es una hora menos.", "Los españoles se acuesta a las doce."],
          errors: { "Los rumanos cena a las siete.": "Los rumanos cenan a las siete.", "En Rumanía es una hora menos.": "En Rumanía es una hora más.", "Los españoles se acuesta a las doce.": "Los españoles se acuestan a las doce." },
          explanation: "Ellos cenan, ellos se acuestan. Y en Rumanía es una hora más.",
        })],
        [slate("Los españoles cenan tarde.")], [slate("Los rumanos cena a las siete.")], [slate("En España comen a las dos y media.")], [slate("En Rumanía es una hora menos.")], [slate("Los españoles se acuesta a las doce.")],
      ],
    },
  ],
};

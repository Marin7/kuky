// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 5: Expresar frecuencia: adverbios de frecuencia — Siempre, a veces, nunca: ¿con qué frecuencia?
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "frecuencia-siempre": "Diez círculos: diez verdes", "frecuencia-normalmente": "Diez círculos: ocho verdes", "frecuencia-a-menudo": "Diez círculos: seis verdes",
  "frecuencia-a-veces": "Diez círculos: cuatro verdes", "frecuencia-casi-nunca": "Diez círculos: uno verde", "frecuencia-nunca": "Diez círculos: cero verdes",
  "semana-7": "Una semana con siete días marcados", "semana-1": "Una semana con un día marcado", "semana-2": "Una semana con dos días marcados", "semana-3": "Una semana con tres días marcados",
  "semana-martin": "La semana de Martin. Ducha: siete días. Guitarra: cuatro días. Bici: dos días. Cine: un día. Avión: cero días",
  "semana-paula": "La semana de Paula. Desayuno: siete días. Paseo: cinco días. Fotos: tres días. Cine: un día. Queso: cero días",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: `frecuencia-${name}`, alt: ALT[`frecuencia-${name}`], label: "¿Con qué frecuencia?" }, back, { color: "green" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "6e740743-44e0-4819-9768-76e64b089009",
  pages: [
    {
      key: "siempre-a-veces-nunca",
      title: "Siempre, a veces, nunca",
      description: "",
      slide: true,
      vocab: [["siempre", "mereu, întotdeauna", "always"], ["a veces", "uneori", "sometimes"], ["nunca", "niciodată", "never"], ["¿Con qué frecuencia?", "Cât de des?", "How often?"]],
      rows: [[
        group([[pic("frecuencia-siempre")], ["### Siempre\n**Siempre** desayuno."]]),
        group([[pic("frecuencia-a-veces")], ["### A veces\n**A veces** voy al cine."]]),
        group([[pic("frecuencia-nunca")], ["### Nunca\n**Nunca** como queso."]]),
      ]],
    },
    {
      key: "seis-palabras",
      title: "Seis palabras",
      description: "Mira los círculos verdes. Después, toca la tarjeta.",
      vocab: [["siempre", "mereu, întotdeauna", "always"], ["normalmente", "de obicei", "usually"], ["a menudo", "des, adesea", "often"], ["a veces", "uneori", "sometimes"], ["casi nunca", "aproape niciodată", "hardly ever"], ["nunca", "niciodată", "never"]],
      rows: [
        [flip("siempre", "siempre"), flip("normalmente", "normalmente"), flip("a-menudo", "a menudo")],
        [flip("a-veces", "a veces"), flip("casi-nunca", "casi nunca"), flip("nunca", "nunca")],
      ],
    },
    {
      key: "une-frecuencia",
      title: "¿Mucho o poco?",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["frecuencia-a-veces", "frecuencia-siempre", "frecuencia-casi-nunca"].map(pic),
        ["frecuencia-normalmente", "frecuencia-nunca", "frecuencia-a-menudo"].map(pic),
        ["nunca", "a menudo", "siempre"].map((w) => word(w)),
        ["a veces", "casi nunca", "normalmente"].map((w) => word(w)),
        [match({ pairs: [["frecuencia-a-veces", "a veces"], ["frecuencia-siempre", "siempre"], ["frecuencia-casi-nunca", "casi nunca"], ["frecuencia-normalmente", "normalmente"], ["frecuencia-nunca", "nunca"], ["frecuencia-a-menudo", "a menudo"]], explanation: "¡Muy bien! Diez círculos verdes: siempre. Cero círculos: nunca." })],
      ],
    },
    {
      key: "de-mas-a-menos",
      title: "De siempre a nunca",
      description: "Pon las palabras en orden: primero «siempre», al final «nunca».",
      rows: [
        ["a veces", "nunca", "normalmente"].map((w) => word(w, { size: "LARGE" })),
        ["siempre", "casi nunca", "a menudo"].map((w) => word(w, { size: "LARGE" })),
        [sort({ items: ["siempre", "normalmente", "a menudo", "a veces", "casi nunca", "nunca"], explanation: "¡Genial! Siempre, normalmente, a menudo, a veces, casi nunca, nunca." })],
      ],
    },
    {
      key: "a-la-semana",
      title: "¿Cuántas veces a la semana?",
      description: "",
      slide: true,
      vocab: [["la semana", "săptămâna", "week"], ["todos los días", "în fiecare zi", "every day"], ["una vez a la semana", "o dată pe săptămână", "once a week"], ["dos veces a la semana", "de două ori pe săptămână", "twice a week"], ["tres veces", "de trei ori", "three times"], ["¿Cuántas veces?", "De câte ori?", "How many times?"]],
      rows: [
        [group([[pic("semana-7")], ["### Todos los días"]]), group([[pic("semana-3")], ["### Tres veces a la semana"]]), group([[pic("semana-2")], ["### Dos veces a la semana"]]), group([[pic("semana-1")], ["### Una vez a la semana"]])],
      ],
    },
    {
      key: "mira-la-semana",
      title: "Mira la semana",
      description: "¿Con qué frecuencia? Elige.",
      rows: [
        ...askRow([
          ["s1", [[pic("semana-2")], ["Nado…"]], ["dos veces a la semana", "todos los días", "tres veces a la semana"], [1, 0, 2], "Dos días en verde: dos veces a la semana."],
          ["s2", [[pic("semana-7")], ["Leo…"]], ["todos los días", "casi nunca", "una vez a la semana"], [2, 1, 0], "Siete días en verde: todos los días."],
          ["s3", [[pic("semana-1")], ["Cocino…"]], ["una vez a la semana", "siempre", "tres veces a la semana"], [2, 0, 1], "Un día en verde: una vez a la semana."],
        ]),
      ],
    },
    {
      key: "semana-de-martin",
      title: "La semana de Martin",
      description: "Mira la semana de Martin y arrastra las palabras.",
      rows: [
        [pic("semana-martin"), group([[box("Martin ___ se ducha.")], [box("___ toca la guitarra.")], [box("___ monta en bici.")], [box("Va al cine ___.")], [box("___ viaja en avión.")]])],
        [group([["a veces", "nunca", "siempre"].map((w) => word(w)), ["una vez a la semana", "a menudo"].map((w) => word(w))])],
        [drag({
          items: ["a veces", "nunca", "siempre", "una vez a la semana", "a menudo"],
          targets: [["Martin ___ se ducha.", "siempre"], ["___ toca la guitarra.", "a menudo"], ["___ monta en bici.", "a veces"], ["Va al cine ___.", "una vez a la semana"], ["___ viaja en avión.", "nunca"]],
          explanation: "Siete días: siempre. Cuatro: a menudo. Dos: a veces. Cero: nunca. ¡Muy bien!",
        })],
      ],
    },
    {
      key: "semana-de-paula",
      title: "La semana de Paula",
      description: "Mira la semana de Paula y elige.",
      rows: [
        [pic("semana-paula")],
        ...askRow([
          ["p1", [["### ¿Con qué frecuencia desayuna?"]], ["todos los días", "a veces", "nunca"], [1, 0, 2], "Siete días en verde: Paula desayuna todos los días."],
          ["p2", [["### ¿Con qué frecuencia va al cine?"]], ["una vez a la semana", "dos veces a la semana", "siempre"], [1, 2, 0], "Paula va al cine el domingo: una vez a la semana."],
        ]),
        ...askRow([
          ["p3", [["### ¿Con qué frecuencia pasea?"]], ["a menudo", "nunca", "casi nunca"], [2, 0, 1], "Cinco días en verde: Paula pasea a menudo."],
          ["p4", [["### ¿Con qué frecuencia come queso?"]], ["nunca", "a menudo", "siempre"], [2, 1, 0], "A Paula no le gusta el queso: nunca come queso."],
        ]),
      ],
    },
    {
      key: "atencion-nunca",
      title: "¡Atención con «nunca»!",
      description: "",
      slide: true,
      vocab: [["Nunca como queso", "Nu mănânc niciodată brânză", "I never eat cheese"], ["No como queso nunca", "Nu mănânc brânză niciodată", "I never eat cheese"]],
      rows: [[
        group([[img("cosa-queso", "Un queso amarillo")], ["### Nunca + verbo\n**Nunca** como queso."]]),
        group([[img("cosa-queso", "Un queso amarillo", { id: "queso-2" })], ["### No + verbo + nunca\n**No** como queso **nunca**."]]),
      ]],
    },
    {
      key: "frase-en-orden",
      title: "La frase en orden",
      description: "Pon las palabras en orden.",
      rows: [
        [img("cosa-avion", "Un avión")],
        [word("nunca.", { id: "a4" }), word("viajo", { id: "a2" }), word("No", { id: "a1" }), word("en avión", { id: "a3" })],
        [sort({ prompt: "Frase 1: «No…»", items: ["a1", "a2", "a3", "a4"], explanation: "No viajo en avión nunca. = Nunca viajo en avión." })],
        [img("ocio-cine", "Tres personas en el cine")],
        [word("al cine", { id: "b3" }), word("Paula", { id: "b1" }), word("una vez a la semana.", { id: "b4" }), word("va", { id: "b2" })],
        [sort({ prompt: "Frase 2: «Paula…»", items: ["b1", "b2", "b3", "b4"], explanation: "Paula va al cine una vez a la semana. ¡Muy bien!" })],
      ],
    },
    {
      key: "mucho-o-poco",
      title: "¿Muchas veces o pocas?",
      description: "Pon cada palabra en su grupo.",
      vocab: [["muchas veces", "de multe ori", "many times"], ["pocas veces", "de puține ori", "few times"], ["una vez al año", "o dată pe an", "once a year"]],
      rows: [
        [group([["### Muchas veces"], [img("frecuencia-normalmente", ALT["frecuencia-normalmente"], { id: "m-si" })]], { id: "g-mucho" }), group([["### Pocas veces o cero"], [img("frecuencia-casi-nunca", ALT["frecuencia-casi-nunca"], { id: "m-no" })]], { id: "g-poco" })],
        ["nunca", "todos los días", "casi nunca", "siempre"].map((w) => word(w)),
        ["a menudo", "una vez al año", "normalmente"].map((w) => word(w)),
        [classify({ categories: [["g-mucho", "todos los días", "siempre", "a menudo", "normalmente"], ["g-poco", "nunca", "casi nunca", "una vez al año"]], explanation: "¡Genial! «Casi nunca» no es cero, pero es muy poco." })],
      ],
    },
    {
      key: "pregunta-respuesta-frecuencia",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      vocab: [["el año", "anul", "year"]],
      rows: [
        ...[
          ["¿Con qué frecuencia te duchas?", "No, nunca. No me gusta."],
          ["¿Con qué frecuencia vas al cine?", "Todos los días, por la mañana."],
          ["¿Comes queso?", "A veces. Me gusta más el tren."],
          ["¿Tocas la guitarra?", "Una vez a la semana, el sábado."],
          ["¿Viajas en avión?", "Sí, a menudo. Me gusta la música."],
        ].map(([a, b]) => [slate(a), word(b, { size: "LARGE" })]),
        [match({
          pairs: [["¿Con qué frecuencia te duchas?", "Todos los días, por la mañana."], ["¿Con qué frecuencia vas al cine?", "Una vez a la semana, el sábado."], ["¿Comes queso?", "No, nunca. No me gusta."], ["¿Tocas la guitarra?", "Sí, a menudo. Me gusta la música."], ["¿Viajas en avión?", "A veces. Me gusta más el tren."]],
          explanation: "¡Perfecto! ¿Y tú? ¿Con qué frecuencia vas al cine?",
        })],
      ],
    },
    {
      key: "escribe-frecuencia",
      title: "Escribe la palabra",
      description: "Mira los círculos y escribe lo que falta.",
      rows: [
        [["siempre", "S _ _ _ _ _ _ desayuno."], ["a-veces", "A v _ _ _ _ leo."], ["nunca", "N _ _ _ _ bailo."]].map(([k, l]) => group([[pic(`frecuencia-${k}`)], [box(l, { id: `w-${k}` })]])),
        [["a-menudo", "A m _ _ _ _ _ cocino."], ["casi-nunca", "C _ _ _ nunca nado."], ["normalmente", "N _ _ _ _ _ _ _ _ _ _ ceno en casa."]].map(([k, l]) => group([[pic(`frecuencia-${k}`)], [box(l, { id: `w-${k}` })]])),
        [blanks({ blanks: [["w-siempre", "siempre"], ["w-a-veces", "a veces", "veces"], ["w-nunca", "nunca"], ["w-a-menudo", "a menudo", "menudo"], ["w-casi-nunca", "casi", "casi nunca"], ["w-normalmente", "normalmente"]], explanation: "¡Muy bien! «A veces» y «a menudo» son dos palabras." })],
      ],
    },
    {
      key: "que-esta-mal-frecuencia",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Siempre me ducho por la mañana.", "Yo como nunca queso.", "No viajo nunca en avión.", "Martin va al cine una vez la semana.", "Todos los día desayuno café.", "Paula pasea a menudo."],
          errors: { "Yo como nunca queso.": "Yo nunca como queso.", "Martin va al cine una vez la semana.": "… una vez a la semana.", "Todos los día desayuno café.": "Todos los días desayuno café." },
          explanation: "Nunca + verbo, una vez a la semana y todos los días.",
        })],
        [slate("Siempre me ducho por la mañana.")], [slate("Yo como nunca queso.")], [slate("No viajo nunca en avión.")], [slate("Martin va al cine una vez la semana.")], [slate("Todos los día desayuno café.")], [slate("Paula pasea a menudo.")],
      ],
    },
  ],
};

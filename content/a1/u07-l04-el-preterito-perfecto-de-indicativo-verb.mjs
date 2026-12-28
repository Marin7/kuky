// A1 · Unidad 7 (Hace buen tiempo) · Lección 4: El pretérito perfecto de indicativo: verbos regulares e irregulares — He viajado, he visto: hablar de lo que has hecho.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "perfecto-hoy": "Paula: «¿Qué has hecho hoy?». Martin: «He visitado el museo»", "perfecto-lista": "La lista de Paula. Sí: museo, paella, fotos. No: postal, compras",
  "perfecto-comido": "Martin, muy contento; no hay paella en el plato", "perfecto-roto": "Chica en la mesa; en el suelo, flores, agua y cristales", "perfecto-dicho": "Martin a Chica: «¡Hola, Chica!»",
  "verbo-viajar": "Una mujer con una maleta; en el cielo, un avión", "verbo-comer": "Martin con una paella", "verbo-beber": "Una mujer con agua", "verbo-dormir": "Un chico en la cama, por la noche", "verbo-escribir": "Paula con una postal", "verbo-abrir": "Un hombre y una puerta",
  "ocio-musica": "Una mujer con auriculares; al lado, notas", "cosa-museo": "Un edificio con columnas", "rutina-ducharse-martin": "Martin en el baño, con agua y jabón", "ocio-compras": "Una mujer con dos bolsas delante de una tienda",
  "irregular-hacer": "Paula con una maleta abierta y ropa", "irregular-ver": "Paula con unos prismáticos en la playa", "irregular-poner": "Paula con un libro; una flecha hacia la mesa", "rutina-volver": "Paula en la calle por la tarde; una flecha hacia la casa",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-vosotros-q": "Paula habla con Martin y una amiga. La luz está en los dos", "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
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

export default {
  lesson: "75f1d44f-0edd-4f20-8d32-db6fdf7b61ed",
  pages: [
    {
      key: "que-has-hecho",
      title: "¿Qué has hecho hoy?",
      description: "",
      slide: true,
      vocab: [["¿Qué has hecho hoy?", "Ce ai făcut azi?", "What have you done today?"], ["He visitado el museo", "Am vizitat muzeul", "I have visited the museum"], ["visitar", "a vizita", "to visit"], ["hoy", "azi", "today"]],
      rows: [[pic("perfecto-hoy"), "### Hoy\nMartin **ha visitado** el museo.\nPaula **ha comido** paella.\n### ¿Cómo es?\n**haber** + visitado, comido…"]],
    },
    {
      key: "la-forma",
      title: "-ado, -ido",
      description: "",
      slide: true,
      vocab: [["he", "am (eu)", "I have"], ["has", "ai", "you have"], ["ha", "a", "he / she has"], ["hemos", "am (noi)", "we have"], ["habéis", "ați", "you (all) have"], ["han", "au", "they have"], ["el participio", "participiul", "the participle"]],
      rows: [
        [
          group([["### Haber\nyo **he**\ntú **has**\nél, ella **ha**\nnosotros **hemos**\nvosotros **habéis**\nellos, ellas **han**"]]),
          group([["### -ar → -ado\nviajar → viaj**ado**\nhablar → habl**ado**"], ["### -er, -ir → -ido\ncomer → com**ido**\nvivir → viv**ido**"]]),
        ],
      ],
    },
    {
      key: "tarjetas",
      title: "Verbos regulares",
      description: "Mira el verbo y di el participio. Después, toca la tarjeta.",
      rows: [
        [flip("verbo-viajar", "viajar", "Ha viajado."), flip("ocio-musica", "escuchar música", "Ha escuchado música."), flip("rutina-ducharse-martin", "ducharse", "Se ha duchado.")],
        [flip("perfecto-comido", "comer", "Ha comido paella."), flip("verbo-beber", "beber", "Ha bebido agua."), flip("verbo-dormir", "dormir", "Ha dormido bien.")],
      ],
      vocab: [["viajado", "călătorit", "travelled"], ["escuchado", "ascultat", "listened"], ["comido", "mâncat", "eaten"], ["bebido", "băut", "drunk"], ["dormido", "dormit", "slept"], ["Me he duchado", "Am făcut duș", "I have had a shower"]],
    },
    {
      key: "ado-o-ido",
      title: "¿-ado o -ido?",
      description: "Arrastra cada verbo a su grupo.",
      rows: [
        [group([["### -ado"]], { id: "g-ado" }), group([["### -ido"]], { id: "g-ido" })],
        ["trabajar", "salir", "cenar", "tener", "pasear"].map((w) => word(w)),
        ["vivir", "comprar", "beber", "nadar", "ir"].map((w) => word(w)),
        [classify({
          categories: [["g-ado", "trabajar", "cenar", "pasear", "comprar", "nadar"], ["g-ido", "salir", "tener", "vivir", "beber", "ir"]],
          explanation: "Trabajado, cenado, comprado… Salido, tenido, vivido… ¡Y el verbo «ir» es «ido»!",
        })],
      ],
      vocab: [["comprar", "a cumpăra", "to buy"], ["ido", "mers", "gone"]],
    },
    {
      key: "he-has-ha",
      title: "¿He, has, ha…?",
      description: "Mira la luz amarilla y arrastra el verbo.",
      rows: [
        ...[[["yo", "Yo ___ viajado."], ["tu", "Tú ___ comido."], ["ella", "Ella ___ cenado."]], [["nosotros", "Nosotros ___ salido."], ["vosotros", "Vosotros ___ dormido."], ["ellos", "Ellos ___ nadado."]]]
          .map((row) => row.map(([p, t]) => group([[pic(`persona-${p}-q`)], [box(t, { id: `v-${p}` })]]))),
        [group([["han", "he", "habéis"].map((w) => word(w)), ["ha", "hemos", "has"].map((w) => word(w))])],
        [drag({
          items: ["han", "he", "habéis", "ha", "hemos", "has"],
          targets: [["v-yo", "he"], ["v-tu", "has"], ["v-ella", "ha"], ["v-nosotros", "hemos"], ["v-vosotros", "habéis"], ["v-ellos", "han"]],
          explanation: "¡Muy bien! Cambia «haber»; el participio es siempre igual: ella ha cenado, ellos han cenado.",
        })],
      ],
    },
    {
      key: "irregulares",
      title: "¡Atención! Irregulares",
      description: "Estos verbos son diferentes. Toca la tarjeta.",
      vocab: [["hecho", "făcut", "done, made"], ["visto", "văzut", "seen"], ["escrito", "scris", "written"], ["abierto", "deschis", "opened"], ["puesto", "pus", "put"], ["vuelto", "întors", "come back"], ["dicho", "spus", "said"], ["roto", "spart, stricat", "broken"], ["romper", "a sparge, a strica", "to break"]],
      rows: [
        [flip("irregular-hacer", "hacer", "Ha hecho la maleta."), flip("irregular-ver", "ver", "Ha visto el mar."), flip("verbo-escribir", "escribir", "Ha escrito una postal."), flip("verbo-abrir", "abrir", "Ha abierto la puerta.")],
        [flip("irregular-poner", "poner", "Ha puesto el libro en la mesa."), flip("rutina-volver", "volver", "Ha vuelto a casa."), flip("perfecto-dicho", "decir", "Ha dicho «hola»."), flip("perfecto-roto", "romper", "¡Chica ha roto el jarrón!")],
      ],
    },
    {
      key: "une",
      title: "Une los verbos",
      description: "Haz clic en un verbo y después en su participio.",
      rows: [
        ["hacer", "ver", "escribir", "abrir"].map((w) => word(w)),
        ["poner", "volver", "decir", "romper"].map((w) => word(w)),
        ["dicho", "abierto", "roto", "hecho"].map((w) => word(w, { color: "green" })),
        ["visto", "vuelto", "escrito", "puesto"].map((w) => word(w, { color: "green" })),
        [match({
          pairs: [["hacer", "hecho"], ["ver", "visto"], ["escribir", "escrito"], ["abrir", "abierto"], ["poner", "puesto"], ["volver", "vuelto"], ["decir", "dicho"], ["romper", "roto"]],
          explanation: "¡Genial! Hecho y dicho; puesto y visto; abierto y vuelto.",
        })],
      ],
    },
    {
      key: "la-lista",
      title: "La lista de Paula",
      description: "Paula está en Madrid. Mira su lista: ¿ya o todavía no?",
      vocab: [["ya", "deja", "already"], ["todavía no", "încă nu", "not yet"], ["la lista", "lista", "the list"], ["la postal", "cartea poștală", "the postcard"], ["ir de compras", "a merge la cumpărături", "to go shopping"]],
      rows: [
        [pic("perfecto-lista"), "**Ya** ha visitado el museo. ✓\n**Todavía no** ha escrito la postal. ✗"],
        [group([["### Ya…"]], { id: "g-ya" }), group([["### Todavía no…"]], { id: "g-no" })],
        ["ha ido de compras", "ha comido paella", "ha hecho fotos"].map((w) => word(w)),
        ["ha visitado el museo", "ha escrito la postal"].map((w) => word(w)),
        [classify({
          categories: [["g-ya", "ha comido paella", "ha hecho fotos", "ha visitado el museo"], ["g-no", "ha ido de compras", "ha escrito la postal"]],
          explanation: "¡Muy bien! Paula ya ha hecho tres cosas. Todavía no ha hecho dos.",
        })],
      ],
    },
    {
      key: "cuando",
      title: "Hoy, esta semana, este año",
      description: "Elige la palabra correcta.",
      vocab: [["esta mañana", "azi-dimineață", "this morning"], ["esta semana", "săptămâna aceasta", "this week"], ["este año", "anul acesta", "this year"], ["alguna vez", "vreodată", "ever"], ["nunca", "niciodată", "never"]],
      rows: [
        ...askRow([
          ["c1", [[pic("verbo-viajar")], ["Este año ___ a España."]], ["he viajado", "viajado", "he viajar"], [1, 0, 2], "«He» + «viajado»: siempre dos palabras."],
          ["c2", [[pic("ocio-compras")], ["Esta mañana Ana ___ de compras."]], ["ha ido", "he ido", "ha irdo"], [1, 2, 0], "Ana (ella): ha ido."],
        ]),
        ...askRow([
          ["c3", [["### ¿Has visto alguna vez el mar?"]], ["Sí, he visto el mar.", "Sí, he veído el mar."], [1, 0], "Ver → visto."],
          ["c4", [["### ¿Has viajado alguna vez a México?"]], ["No, nunca he viajado a México.", "No, he nunca viajado a México."], [1, 0], "«Nunca» va antes de «he»: nunca he viajado."],
        ]),
      ],
    },
    {
      key: "el-jarron",
      title: "¿Quién ha roto el jarrón?",
      description: "Mira el dibujo y elige.",
      vocab: [["el jarrón", "vaza", "the vase"], ["el suelo", "podeaua", "the floor"], ["¿Quién?", "Cine?", "Who?"]],
      rows: [
        [pic("perfecto-roto"), "Paula ha vuelto a casa y ha abierto la puerta. ¡Oh, no! Hay agua y flores en el suelo…"],
        ...askRow([
          ["j1", [["### ¿Quién ha roto el jarrón?"]], ["Chica", "Paula", "Martin"], [1, 2, 0], "Chica está en la mesa. ¡Ha sido Chica!"],
          ["j2", [["### ¿Qué ha abierto Paula?"]], ["la puerta", "la ventana", "la maleta"], [2, 0, 1], "Abrir → abierto. Paula ha abierto la puerta."],
          ["j3", [["### ¿Qué ha dicho Chica?"]], ["¡Miau!", "¡Perdón!", "¡Buenos días!"], [1, 0, 2], "Chica es una gata: ha dicho «¡miau!»."],
        ]),
      ],
    },
    {
      key: "el-dia-de-martin",
      title: "El día de Martin",
      description: "¿Qué ha hecho hoy Martin? Pon las frases en orden.",
      rows: [
        ["Por la noche, ha visto una película."].map(slate),
        ["Se ha levantado a las siete."].map(slate),
        ["A las dos, ha comido con Paula."].map(slate),
        ["Después de la ducha, ha desayunado."].map(slate),
        ["Se ha acostado a las once y media."].map(slate),
        ["Se ha duchado."].map(slate),
        [sort({
          items: ["Se ha levantado a las siete.", "Se ha duchado.", "Después de la ducha, ha desayunado.", "A las dos, ha comido con Paula.", "Por la noche, ha visto una película.", "Se ha acostado a las once y media."],
          explanation: "¡Perfecto! Con «se»: se ha levantado, se ha duchado, se ha acostado. ¿Y tú? ¿Qué has hecho hoy?",
        })],
      ],
      vocab: [["la ducha", "dușul", "the shower"]],
    },
    {
      key: "escribe",
      title: "Escribe el participio",
      description: "Mira el dibujo y escribe el verbo.",
      rows: [
        [["verbo-comer", "Martin ha ___ (comer)."], ["cosa-museo", "He ___ (visitar) el museo."], ["verbo-dormir", "Ha ___ (dormir) bien."]].map(([x, t]) => group([[pic(x)], [box(t)]])),
        [["irregular-hacer", "Paula ha ___ (hacer) la maleta."], ["verbo-escribir", "Paula ha ___ (escribir)."], ["irregular-ver", "Paula ha ___ (ver) el mar."]].map(([x, t]) => group([[pic(x)], [box(t)]])),
        [blanks({
          blanks: [["Martin ha ___ (comer).", "comido"], ["He ___ (visitar) el museo.", "visitado"], ["Ha ___ (dormir) bien.", "dormido"], ["Paula ha ___ (hacer) la maleta.", "hecho"], ["Paula ha ___ (escribir).", "escrito"], ["Paula ha ___ (ver) el mar.", "visto"]],
          explanation: "¡Muy bien! Regulares: comido, visitado, dormido. Irregulares: hecho, escrito, visto.",
        })],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Hoy he comido paella", "Paula ha escribido una postal", "Hemos vuelto a casa", "Yo ha visitado Madrid", "Todavía no han cenado", "¿Qué has hacido hoy?"],
          errors: { "Paula ha escribido una postal": "Paula ha escrito una postal", "Yo ha visitado Madrid": "Yo he visitado Madrid", "¿Qué has hacido hoy?": "¿Qué has hecho hoy?" },
          explanation: "Ha escrito, yo he visitado y ¿qué has hecho? ¡Hoy has aprendido mucho!",
        })],
        ["Hoy he comido paella", "Paula ha escribido una postal"].map(slate),
        ["Hemos vuelto a casa", "Yo ha visitado Madrid"].map(slate),
        ["Todavía no han cenado", "¿Qué has hacido hoy?"].map(slate),
      ],
      vocab: [["aprender", "a învăța", "to learn"]],
    },
  ],
};

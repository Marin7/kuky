// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 2: Tiempo libre — Jugar al fútbol, ir al cine, pasear: ¿qué te gusta hacer?
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its phrase (it is the answer).
const ALT = {
  "ocio-musica": "Una mujer con auriculares; al lado, notas", "ocio-guitarra": "Martin con un instrumento de madera", "ocio-futbol": "Un chico con una pelota delante de una portería",
  "ocio-cartas": "Dos personas en una mesa con corazones, picas y tréboles en la mano", "ocio-peliculas": "Paula y Chica en el sofá, delante de una pantalla, con palomitas", "ocio-cine": "Tres personas en una sala, delante de una pantalla muy grande",
  "ocio-deporte": "Un hombre con dos pesas", "ocio-fotos": "Paula con una cámara en la montaña", "ocio-bici": "Martin con casco sobre dos ruedas",
  "ocio-pasear": "Paula en el parque con un perro", "ocio-amigos": "Paula, Martin y un chico en una mesa con tres zumos", "ocio-compras": "Una mujer con dos bolsas delante de una tienda",
  "casa-salon": "Un sofá, una televisión y una lámpara", "cosa-ciudad": "Muchos edificios, una calle y un coche",
  paula: "Paula, la profesora, sonríe", martin: "Martin, un chico con barba que sonríe",
};
const PLAN = "El fin de semana de Martin. Sábado: por la mañana, bici; por la tarde, cine. Domingo: por la mañana, amigos; por la tarde, guitarra";
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: name, alt: ALT[name], label: "Me gusta…" }, back, { color: "blue" });

// Two framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, text, answers, show]) => group([[text], ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const TALK = [
  "— ¡Hola, Paula! ¿Te gusta ir al cine?", "— ¡Sí! Me gusta mucho.", "— ¿Vamos al cine el sábado?",
  "— ¡Qué bien! ¿A qué hora?", "— A las ocho de la tarde.", "— Perfecto. ¡Hasta el sábado!",
];

export default {
  lesson: "c4f5132c-8691-4a4c-b0a1-cc62c7a7624f",
  pages: [
    {
      key: "que-te-gusta-hacer",
      title: "¿Qué te gusta hacer?",
      description: "",
      slide: true,
      vocab: [
        ["el tiempo libre", "timpul liber", "free time"], ["¿Qué te gusta hacer?", "Ce îți place să faci?", "What do you like doing?"],
        ["hacer", "a face", "to do, to make"], ["pasear", "a se plimba", "to go for a walk"],
      ],
      rows: [
        [
          img("tiempo-libre", "Martin pregunta: «¿Qué te gusta hacer?». Paula responde: «Me gusta pasear»"),
          group([["## Tiempo libre\n— ¿Qué te gusta **hacer** en tu tiempo libre?\n— Me gusta **pasear**."], [pic("ocio-pasear")]]),
        ],
      ],
    },
    {
      key: "en-casa-y-con-amigos",
      title: "Música, juegos y películas",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["escuchar música", "a asculta muzică", "to listen to music"], ["tocar la guitarra", "a cânta la chitară", "to play the guitar"], ["ver películas", "a se uita la filme", "to watch films"],
        ["jugar a las cartas", "a juca cărți", "to play cards"], ["ir al cine", "a merge la cinema", "to go to the cinema"], ["salir con amigos", "a ieși cu prietenii", "to go out with friends"],
      ],
      rows: [
        [flip("ocio-musica", "escuchar música"), flip("ocio-guitarra", "tocar la guitarra"), flip("ocio-peliculas", "ver películas")],
        [flip("ocio-cartas", "jugar a las cartas"), flip("ocio-cine", "ir al cine"), flip("ocio-amigos", "salir con amigos")],
      ],
    },
    {
      key: "deporte-y-paseos",
      title: "Deporte, fotos y paseos",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["jugar al fútbol", "a juca fotbal", "to play football"], ["hacer deporte", "a face sport", "to do sport"], ["montar en bici", "a merge cu bicicleta", "to ride a bike"],
        ["pasear", "a se plimba", "to go for a walk"], ["hacer fotos", "a face poze", "to take photos"], ["ir de compras", "a merge la cumpărături", "to go shopping"],
        ["el paseo", "plimbarea", "the walk"],
      ],
      rows: [
        [flip("ocio-futbol", "jugar al fútbol"), flip("ocio-deporte", "hacer deporte"), flip("ocio-bici", "montar en bici")],
        [flip("ocio-pasear", "pasear"), flip("ocio-fotos", "hacer fotos"), flip("ocio-compras", "ir de compras")],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "",
      slide: true,
      vocab: [
        ["jugar a", "a juca (un joc, un sport)", "to play (a game, a sport)"], ["tocar", "a cânta la (un instrument)", "to play (an instrument)"],
        ["ir a", "a merge la", "to go to"], ["a + el = al", "a + el devine al", "a + el becomes al"],
      ],
      rows: [
        [
          group([[pic("ocio-futbol")], ["### jugar\njugar **al** fútbol\njugar **a las** cartas"]]),
          group([[pic("ocio-guitarra")], ["### tocar\ntocar **la** guitarra"]]),
          group([[pic("ocio-cine")], ["### ir\nir **al** cine\na + el = **al**"]]),
        ],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la actividad",
      description: "Haz clic en un dibujo y después en su actividad.",
      rows: [
        ["ocio-bici", "ocio-musica", "ocio-compras", "ocio-futbol"].map(pic),
        ["ocio-cine", "ocio-fotos", "ocio-pasear", "ocio-cartas"].map(pic),
        ["hacer fotos", "jugar al fútbol", "montar en bici", "jugar a las cartas"].map((w) => word(w)),
        ["ir de compras", "pasear", "escuchar música", "ir al cine"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["ocio-bici", "montar en bici"], ["ocio-musica", "escuchar música"], ["ocio-compras", "ir de compras"], ["ocio-futbol", "jugar al fútbol"],
              ["ocio-cine", "ir al cine"], ["ocio-fotos", "hacer fotos"], ["ocio-pasear", "pasear"], ["ocio-cartas", "jugar a las cartas"],
            ],
            explanation: "¡Muy bien! Ocho actividades para tu tiempo libre.",
          }),
        ],
      ],
    },
    {
      key: "que-verbo-es",
      title: "¿Qué verbo es?",
      description: "Mira el dibujo y arrastra el verbo que falta.",
      vocab: [["el verbo", "verbul", "the verb"]],
      rows: [
        ...[
          [["ocio-guitarra", "___ la guitarra"], ["ocio-deporte", "___ deporte"], ["ocio-peliculas", "___ películas"]],
          [["ocio-cartas", "___ a las cartas"], ["ocio-amigos", "___ con amigos"], ["ocio-bici", "___ en bici"]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `v-${x}` })]]))),
        [group([["salir", "ver", "jugar", "montar", "hacer", "tocar"].map((w) => word(w))])],
        [
          drag({
            items: ["salir", "ver", "jugar", "montar", "hacer", "tocar"],
            targets: [["v-ocio-guitarra", "tocar"], ["v-ocio-deporte", "hacer"], ["v-ocio-peliculas", "ver"], ["v-ocio-cartas", "jugar"], ["v-ocio-amigos", "salir"], ["v-ocio-bici", "montar"]],
            explanation: "¡Genial! Tocar la guitarra, pero jugar a las cartas.",
          }),
        ],
      ],
    },
    {
      key: "en-casa-o-fuera",
      title: "¿En casa o fuera?",
      description: "Arrastra cada actividad a su grupo.",
      vocab: [["en casa", "acasă", "at home"], ["fuera", "afară, în oraș", "out, outside"], ["normalmente", "de obicei", "usually"], ["ver la televisión", "a se uita la televizor", "to watch TV"]],
      rows: [
        [group([["### En casa"], [pic("casa-salon")]], { id: "g-casa" }), group([["### Fuera"], [pic("cosa-ciudad")]], { id: "g-fuera" })],
        ["montar en bici", "ver la televisión", "ir al cine", "dormir"].map((w) => word(w)),
        ["cocinar", "ir de compras", "leer en la cama", "pasear"].map((w) => word(w)),
        [
          classify({
            prompt: "Normalmente, ¿dónde?",
            categories: [["g-casa", "ver la televisión", "dormir", "cocinar", "leer en la cama"], ["g-fuera", "montar en bici", "ir al cine", "ir de compras", "pasear"]],
            explanation: "¡Muy bien! La cama y la cocina están en casa. El cine está fuera.",
          }),
        ],
      ],
    },
    {
      key: "el-fin-de-semana",
      title: "El fin de semana de Martin",
      description: "",
      slide: true,
      vocab: [
        ["el fin de semana", "sfârșitul de săptămână, weekendul", "the weekend"], ["el sábado", "sâmbătă", "(on) Saturday"], ["el domingo", "duminică", "(on) Sunday"],
        ["por la mañana", "dimineața", "in the morning"], ["por la tarde", "după-amiaza", "in the afternoon"],
      ],
      rows: [
        [
          img("plan-martin", PLAN),
          group([["## El fin de semana\nel **sábado** y el **domingo**\n### ¿Cuándo?\n**por la** mañana\n**por la** tarde"]]),
        ],
      ],
    },
    {
      key: "el-plan",
      title: "¿Cuándo?",
      description: "Mira el plan de Martin y elige.",
      vocab: [["¿Cuándo?", "Când?", "When?"], ["el plan", "planul", "the plan"]],
      rows: [
        [img("plan-martin", PLAN)],
        ...askRow([
          ["p1", "### El sábado por la mañana", ["montar en bici", "ir al cine", "tocar la guitarra"], [1, 0, 2], "El sábado por la mañana hay sol: ¡bici!"],
          ["p2", "### El domingo por la tarde", ["tocar la guitarra", "salir con amigos", "montar en bici"], [1, 2, 0], "El domingo por la tarde, Martin está en casa con su guitarra."],
        ]),
        ...askRow([
          ["p3", "### Ir al cine", ["el sábado por la tarde", "el sábado por la mañana", "el domingo por la tarde"], [0, 1, 2], "El cine es el sábado por la tarde."],
          ["p4", "### Salir con amigos", ["el domingo por la mañana", "el sábado por la tarde", "el domingo por la tarde"], [2, 1, 0], "Martin está con sus amigos el domingo por la mañana."],
        ]),
      ],
    },
    {
      key: "pregunta-y-respuesta",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      vocab: [["¿Cuándo?", "Când?", "When?"], ["¿Con quién?", "Cu cine?", "Who with?"], ["el amigo / la amiga", "prietenul / prietena", "the friend"]],
      rows: [
        [
          group([[word("¿Qué te gusta hacer?")], [word("¿Te gusta el fútbol?")], [word("¿Qué le gusta hacer a Paula?")], [word("¿Cuándo?")], [word("¿Con quién?")]]),
          group([[slate("Le gusta hacer fotos.")], [slate("Con mis amigos.")], [slate("Me gusta tocar la guitarra.")], [slate("El sábado por la tarde.")], [slate("Sí, me gusta mucho.")]]),
        ],
        [
          match({
            pairs: [
              ["¿Qué te gusta hacer?", "Me gusta tocar la guitarra."], ["¿Te gusta el fútbol?", "Sí, me gusta mucho."], ["¿Qué le gusta hacer a Paula?", "Le gusta hacer fotos."],
              ["¿Cuándo?", "El sábado por la tarde."], ["¿Con quién?", "Con mis amigos."],
            ],
            explanation: "¡Perfecto! te gusta → me gusta, le gusta → le gusta.",
          }),
        ],
      ],
    },
    {
      key: "vamos-al-cine",
      title: "¿Vamos al cine?",
      description: "Martin pregunta y Paula responde. Ordena las frases.",
      vocab: [["¿Vamos al cine?", "Mergem la cinema?", "Shall we go to the cinema?"], ["¡Hasta el sábado!", "Pe sâmbătă!", "See you on Saturday!"], ["Perfecto", "Perfect", "Perfect"]],
      rows: [
        [pic("martin"), pic("ocio-cine"), pic("paula")],
        ...[2, 5, 0, 4, 1, 3].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Genial! Primero «¿Te gusta…?», después «¿Vamos…?» y al final la hora." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe la palabra que falta.",
      rows: [
        ...[
          [["ocio-futbol", "jugar ___ fútbol"], ["ocio-guitarra", "tocar ___ guitarra"], ["ocio-cine", "ir ___ cine"], ["ocio-amigos", "salir ___ amigos"]],
          [["ocio-musica", "___ música"], ["ocio-fotos", "___ fotos"], ["ocio-bici", "___ en bici"], ["ocio-compras", "___ de compras"]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-ocio-futbol", "al"], ["w-ocio-guitarra", "la"], ["w-ocio-cine", "al"], ["w-ocio-amigos", "con"],
              ["w-ocio-musica", "escuchar"], ["w-ocio-fotos", "hacer"], ["w-ocio-bici", "montar"], ["w-ocio-compras", "ir"],
            ],
            explanation: "¡Perfecto! «Jugar al fútbol», «ir al cine»: a + el = al.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Martin habla de su tiempo libre.",
      rows: [
        [pic("ocio-guitarra"), pic("ocio-bici"), pic("ocio-cine")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Me gusta jugar la guitarra", "Me gusta montar en bici", "Me gusta ir a el cine", "Me gusta salir con amigos", "Me gusta hacer deporte", "Me gustan escuchar música"],
            errors: { "Me gusta jugar la guitarra": "Me gusta tocar la guitarra", "Me gusta ir a el cine": "Me gusta ir al cine", "Me gustan escuchar música": "Me gusta escuchar música" },
            explanation: "Tocar la guitarra. A + el = al. Y con un verbo, siempre «me gusta».",
          }),
        ],
        ["Me gusta jugar la guitarra", "Me gusta montar en bici"].map(slate),
        ["Me gusta ir a el cine", "Me gusta salir con amigos"].map(slate),
        ["Me gusta hacer deporte", "Me gustan escuchar música"].map(slate),
      ],
    },
  ],
};

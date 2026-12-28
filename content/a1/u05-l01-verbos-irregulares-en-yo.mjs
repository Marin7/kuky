// A1 · Unidad 5 (De compras juntos) · Lección 1: Verbos irregulares en «yo» — Hago, salgo, veo, sé: solo la primera persona (yo) es diferente.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its verb (it is the answer).
const DOES = {
  hacer: "con una maleta abierta y ropa", poner: "con un libro; una flecha hacia la mesa", salir: "con una maleta delante de su casa; una flecha hacia la calle",
  ver: "con unos prismáticos en la playa", dar: "con agua; una flecha hacia Chica",
  saber: "delante de una pizarra: 2 + 2 = ?; una bombilla con luz", conocer: "piensa en una ciudad de España con una iglesia muy alta",
};
const ALT = {
  ...Object.fromEntries(Object.entries(DOES).flatMap(([k, d]) => [[`irregular-${k}`, `Paula ${d}`], [`irregular-${k}-martin`, `Martin ${d}`]])),
  "irregular-traer": "Paula con churros; una flecha hacia Martin", "irregular-traer-martin": "Martin con churros; una flecha hacia Paula",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin",
  "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos", "cosa-estacion": "Un tren y un reloj",
  "ocio-amigos": "Paula, Martin y un chico en una mesa con tres zumos",
  "verbo-nadar": "Un hombre en el agua del mar", "cosa-ciudad": "Muchos edificios, una calle y un coche",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, verb, back) => card({ img: `irregular-${name}`, alt: ALT[`irregular-${name}`], label: `${verb}: yo…` }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "5474576d-8229-4acd-91ba-0f6c89df9ac9",
  pages: [
    {
      key: "yo-es-diferente",
      title: "¡«Yo» es diferente!",
      description: "",
      slide: true,
      vocab: [["hacer la maleta", "a face bagajul", "to pack your suitcase"], ["salir de casa", "a ieși, a pleca de acasă", "to leave home"], ["diferente", "diferit", "different"], ["regular", "regulat", "regular"]],
      rows: [
        [
          group([[pic("irregular-hacer")], ["### hacer\nyo **hago**\ntú haces\nél, ella hace"]]),
          group([[pic("irregular-salir")], ["### salir\nyo **salgo**\ntú sales\nél, ella sale"]]),
        ],
        ["Solo **yo** es diferente. Tú, él, ella… son regulares."],
      ],
    },
    {
      key: "yo-go",
      title: "Yo hago, yo salgo",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["hacer / yo hago", "a face / eu fac", "to do, to make / I do"], ["poner / yo pongo", "a pune / eu pun", "to put / I put"],
        ["salir / yo salgo", "a ieși, a pleca / eu ies, plec", "to go out, to leave / I go out"], ["traer / yo traigo", "a aduce / eu aduc", "to bring / I bring"],
      ],
      rows: [
        [flip("hacer", "hacer", "Hago la maleta."), flip("poner", "poner", "Pongo el libro en la mesa.")],
        [flip("salir", "salir", "Salgo de casa."), flip("traer", "traer", "Traigo churros.")],
      ],
    },
    {
      key: "yo-otros",
      title: "Yo veo, yo sé",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["ver / yo veo", "a vedea / eu văd", "to see / I see"], ["dar / yo doy", "a da / eu dau", "to give / I give"],
        ["saber / yo sé", "a ști / eu știu", "to know (facts, how to) / I know"], ["conocer / yo conozco", "a cunoaște / eu cunosc", "to know (people, places) / I know"], ["la respuesta", "răspunsul", "the answer"],
      ],
      rows: [
        [flip("ver", "ver", "Veo la playa."), flip("dar", "dar", "Doy agua a Chica.")],
        [flip("saber", "saber", "Sé la respuesta."), flip("conocer", "conocer", "Conozco Barcelona.")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la frase",
      description: "Haz clic en un dibujo y después en su frase.",
      rows: [
        ["irregular-salir", "irregular-saber", "irregular-traer", "irregular-ver"].map(pic),
        ["irregular-poner", "irregular-conocer", "irregular-hacer", "irregular-dar"].map(pic),
        ["Veo la playa", "Hago la maleta", "Sé la respuesta", "Pongo el libro en la mesa"].map((w) => word(w)),
        ["Conozco Barcelona", "Salgo de casa", "Doy agua a Chica", "Traigo churros"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["irregular-salir", "Salgo de casa"], ["irregular-saber", "Sé la respuesta"], ["irregular-traer", "Traigo churros"], ["irregular-ver", "Veo la playa"],
              ["irregular-poner", "Pongo el libro en la mesa"], ["irregular-conocer", "Conozco Barcelona"], ["irregular-hacer", "Hago la maleta"], ["irregular-dar", "Doy agua a Chica"],
            ],
            explanation: "¡Muy bien! Paula habla: yo hago, yo salgo, yo veo…",
          }),
        ],
      ],
    },
    {
      key: "la-palabra-yo",
      title: "¿Cómo es «yo»?",
      description: "Arrastra cada palabra a su verbo.",
      rows: [
        ["hacer", "poner", "salir", "traer"].map((v) => box(`${v} → yo…`, { id: `y-${v}` })),
        ["ver", "dar", "saber", "conocer"].map((v) => box(`${v} → yo…`, { id: `y-${v}` })),
        [group([["sé", "traigo", "doy", "hago"].map((w) => word(w)), ["conozco", "pongo", "veo", "salgo"].map((w) => word(w))])],
        [
          drag({
            items: ["sé", "traigo", "doy", "hago", "conozco", "pongo", "veo", "salgo"],
            targets: [["y-hacer", "hago"], ["y-poner", "pongo"], ["y-salir", "salgo"], ["y-traer", "traigo"], ["y-ver", "veo"], ["y-dar", "doy"], ["y-saber", "sé"], ["y-conocer", "conozco"]],
            explanation: "¡Perfecto! Cuatro verbos con -go: hago, pongo, salgo, traigo. Y cuatro más: veo, doy, sé, conozco.",
          }),
        ],
      ],
    },
    {
      key: "go-o-regular",
      title: "¿Con -go o regular?",
      description: "Piensa en «yo» y arrastra cada verbo a su grupo.",
      rows: [
        [group([["### yo …go\nhacer → ha**go**"]], { id: "g-go" }), group([["### yo …o\nhablar → habl**o**"]], { id: "g-reg" })],
        ["comer", "salir", "vivir", "poner"].map((w) => word(w)),
        ["traer", "beber", "viajar", "escribir"].map((w) => word(w)),
        [
          classify({
            categories: [["g-go", "salir", "poner", "traer"], ["g-reg", "comer", "vivir", "beber", "viajar", "escribir"]],
            explanation: "¡Genial! Salgo, pongo, traigo; pero como, vivo, bebo, viajo, escribo.",
          }),
        ],
      ],
    },
    {
      key: "toda-la-tabla",
      title: "Yo, tú, nosotros…",
      description: "",
      vocab: [["Hago fotos", "Fac poze", "I take photos"], ["Salgo con amigos", "Ies cu prietenii", "I go out with friends"]],
      rows: [
        [
          group([["## hacer"], ["yo **hago**\ntú haces\nél, ella hace", "nosotros hacemos\nvosotros hacéis\nellos, ellas hacen"]]),
          group([["## salir"], ["yo **salgo**\ntú sales\nél, ella sale", "nosotros salimos\nvosotros salís\nellos, ellas salen"]]),
        ],
        [
          group([["## dar"], ["yo **doy**\ntú das\nél, ella da", "nosotros damos\nvosotros dais\nellos, ellas dan"]]),
          group([["## ver"], ["yo **veo**\ntú ves\nél, ella ve", "nosotros vemos\nvosotros veis\nellos, ellas ven"]]),
        ],
      ],
    },
    {
      key: "quien-es",
      title: "¿Yo, tú o él?",
      description: "Mira el verbo y arrastra cada palabra a su grupo.",
      rows: [
        [
          group([["### yo"], [pic("persona-yo-q")]], { id: "g-yo" }),
          group([["### tú"], [pic("persona-tu-q")]], { id: "g-tu" }),
          group([["### él"], [pic("persona-el-q")]], { id: "g-el" }),
        ],
        ["haces", "sé", "pone"].map((w) => word(w)),
        ["traigo", "sabe", "conoces"].map((w) => word(w)),
        ["da", "sales", "conozco"].map((w) => word(w)),
        [
          classify({
            categories: [["g-yo", "sé", "traigo", "conozco"], ["g-tu", "haces", "conoces", "sales"], ["g-el", "pone", "sabe", "da"]],
            explanation: "¡Muy bien! Tú: siempre con -s. Yo: la palabra diferente.",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "¿Quién es? Elige el verbo correcto.",
      rows: [
        ...askRow([
          ["q1", [[pic("irregular-hacer-martin")], ["Martin ___ la maleta."]], ["hace", "hago", "haces"], [1, 0, 2], "Martin = él: él hace."],
          ["q2", [[pic("irregular-salir")], ["— Yo ___ de casa a las ocho."]], ["salgo", "sale", "salo"], [2, 1, 0], "Con «yo», salir es diferente: salgo."],
          ["q3", [[pic("irregular-ver-martin")], ["— ¿Tú ___ la playa?"]], ["ves", "veo", "ve"], [1, 2, 0], "Con «tú», el final es -s: ves."],
        ]),
        ...askRow([
          ["q4", [[pic("irregular-conocer")], ["— Yo ___ Barcelona."]], ["conozco", "conoco", "conoce"], [0, 2, 1], "Yo conozco, con «z» y «c»."],
          ["q5", [[pic("ocio-amigos")], ["Nosotros ___ con amigos."]], ["salimos", "salgo", "salen"], [1, 2, 0], "Nosotros es regular: salimos."],
          ["q6", [[pic("irregular-saber")], ["— Yo ___ la respuesta."]], ["sé", "sabo", "sabe"], [2, 0, 1], "Yo sé: ¡una palabra muy pequeña!"],
        ]),
      ],
    },
    {
      key: "saber-o-conocer",
      title: "¿Sé o conozco?",
      description: "Mira los dibujos y arrastra cada palabra a su grupo.",
      vocab: [["Sé nadar", "Știu să înot", "I can swim, I know how to swim"], ["Conozco a Paula", "O cunosc pe Paula", "I know Paula"], ["el número de teléfono", "numărul de telefon", "the phone number"]],
      rows: [
        [
          group([["### Sé…"], [pic("verbo-nadar")], ["**Sé** nadar."]], { id: "g-se" }),
          group([["### Conozco…"], [pic("cosa-ciudad")], ["**Conozco** la ciudad. **Conozco a** Paula."]], { id: "g-conozco" }),
        ],
        ["cocinar", "Madrid", "la respuesta", "a tu hermana"].map((w) => word(w)),
        ["a Martin", "tocar la guitarra", "España", "tu número de teléfono"].map((w) => word(w)),
        [
          classify({
            categories: [["g-se", "cocinar", "la respuesta", "tocar la guitarra", "tu número de teléfono"], ["g-conozco", "Madrid", "a tu hermana", "a Martin", "España"]],
            explanation: "¡Genial! Conozco lugares y personas. Sé cocinar y sé la respuesta.",
          }),
        ],
      ],
    },
    {
      key: "el-viaje-de-martin",
      title: "El viaje de Martin",
      description: "Lee y ordena los dibujos.",
      vocab: [["la estación", "gara", "the station"], ["primero", "mai întâi", "first"], ["por la noche", "seara, noaptea", "in the evening, at night"]],
      rows: [
        [group([["**Martin:** Primero, **hago** la maleta. A las ocho, **salgo** de casa.\nEn la estación, **veo** mi tren. ¡Buen viaje!\nEn Valencia, **veo** la playa.\nPor la noche, **traigo** churros a Paula."]])],
        ["irregular-ver-martin", "irregular-salir-martin", "irregular-traer-martin", "irregular-hacer-martin", "cosa-estacion"].map(pic),
        [
          sort({
            items: ["irregular-hacer-martin", "irregular-salir-martin", "cosa-estacion", "irregular-ver-martin", "irregular-traer-martin"],
            explanation: "¡Perfecto! La maleta, la casa, la estación, la playa y los churros.",
          }),
        ],
      ],
    },
    {
      key: "pregunta-y-respuesta",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      vocab: [["¿Qué haces?", "Ce faci?", "What do you do? / What are you doing?"], ["¿Conoces Madrid?", "Cunoști Madridul?", "Do you know Madrid?"]],
      rows: [
        ...[
          ["¿Qué haces el sábado?", "No, pero conozco Barcelona."],
          ["¿Sabes nadar?", "Salgo a las nueve."],
          ["¿Conoces Madrid?", "Traigo zumo y churros."],
          ["¿A qué hora sales de casa?", "Hago deporte."],
          ["¿Qué traes?", "Sí, sé nadar muy bien."],
        ].map(([a, b]) => [slate(a), word(b, { size: "LARGE" })]),
        [
          match({
            pairs: [
              ["¿Qué haces el sábado?", "Hago deporte."], ["¿Sabes nadar?", "Sí, sé nadar muy bien."], ["¿Conoces Madrid?", "No, pero conozco Barcelona."],
              ["¿A qué hora sales de casa?", "Salgo a las nueve."], ["¿Qué traes?", "Traigo zumo y churros."],
            ],
            explanation: "¡Muy bien! ¿Haces? → Hago. ¿Sabes? → Sé. ¿Y tú? ¿Qué haces el sábado?",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe el verbo",
      description: "Mira quién es y escribe el verbo.",
      rows: [
        ...[
          [["irregular-hacer", "Yo ___ la maleta. (hacer)"], ["irregular-poner", "Yo ___ el libro en la mesa. (poner)"], ["irregular-traer-martin", "Martin ___ churros. (traer)"], ["irregular-ver", "Yo ___ la playa. (ver)"]],
          [["irregular-salir-martin", "¿Tú ___ de casa? (salir)"], ["irregular-dar", "Yo ___ agua a Chica. (dar)"], ["irregular-saber", "Yo ___ la respuesta. (saber)"], ["irregular-conocer", "Yo ___ Barcelona. (conocer)"]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-irregular-hacer", "hago"], ["w-irregular-poner", "pongo"], ["w-irregular-traer-martin", "trae"], ["w-irregular-ver", "veo"],
              ["w-irregular-salir-martin", "sales"], ["w-irregular-dar", "doy"], ["w-irregular-saber", "sé"], ["w-irregular-conocer", "conozco"],
            ],
            explanation: "¡Perfecto! Yo es diferente; tú sales y Martin trae son regulares.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira quién es y mira el verbo.",
      rows: [
        [pic("irregular-hacer"), pic("irregular-saber"), pic("irregular-salir-martin")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Yo hago la maleta", "Yo sabo la respuesta", "Martin salgo de casa", "Tú conoces Madrid", "Yo pono el libro en la mesa", "Nosotros vemos la playa"],
            errors: { "Yo sabo la respuesta": "Yo sé la respuesta", "Martin salgo de casa": "Martin sale de casa", "Yo pono el libro en la mesa": "Yo pongo el libro en la mesa" },
            explanation: "Yo sé, yo pongo, pero Martin sale.",
          }),
        ],
        ["Yo hago la maleta", "Yo sabo la respuesta"].map(slate),
        ["Martin salgo de casa", "Tú conoces Madrid"].map(slate),
        ["Yo pono el libro en la mesa", "Nosotros vemos la playa"].map(slate),
      ],
    },
  ],
};

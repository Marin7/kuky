// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 7: ¿Cómo eres? y ¿Cómo estás? — Soy simpático, estoy cansado: ser para siempre, estar para hoy
import { img, btn, box, group, card, choice, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its adjective (it is the answer).
const ALT = {
  "ser-alto": "Martin al lado de una puerta pequeña", "ser-baja": "Una mujer al lado de una puerta muy grande",
  "ser-joven": "Un chico con una tarta: 17 años", "ser-mayor": "Un hombre con el pelo gris y una tarta: 90 años",
  "ser-simpatica": "Paula sonríe y ayuda a una mujer con un mapa; dos corazones", "ser-timido": "Un chico con la cara roja detrás de una cortina; lejos, dos personas",
  "ser-divertido": "Martin con un gorro de fiesta y una nariz roja: ¡ja, ja!", "ser-trabajadora": "Paula con un ordenador y muchos libros",
  "estar-contento": "Martin se ríe; al lado, el sol y dos corazones", "estar-triste-martin": "Martin llora; al lado, la lluvia",
  "estar-cansada": "Paula abre la boca y cierra los ojos; al lado, la luna", "estar-enfadada": "Paula está roja; al lado, dos rayos",
  "estar-enfermo": "Martin tiene un termómetro en la boca; al lado, un jarabe",
  "como-eres-paula-q": "Martin pregunta y Paula responde: «Soy simpática»", "como-estas-paula-q": "Martin pregunta y Paula responde: «Estoy cansada»",
  "como-eres-martin-q": "Paula pregunta y Martin responde: «Soy divertido»", "como-estas-martin-q": "Paula pregunta y Martin responde: «Estoy enfermo»",
  paula: "Paula, la profesora, sonríe", martin: "Martin, un chico con barba que sonríe",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// Framed pictures, each with its own two or three answers; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, name, text, answers, show]) => group([[pic(name)], ...(text ? [[text]] : []), show.map((i) => word(answers[i], { id: `${key}-${i}` }))])),
  list.map(([key, , , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const TALK = [
  "— ¡Hola, Martin! ¿Cómo estás hoy?", "— Estoy muy contento. ¡Mi prima está en Madrid!", "— ¡Qué bien! ¿Y cómo es tu prima?",
  "— Es joven y muy simpática.", "— ¿Es alta?", "— No, es baja. ¡Yo soy alto!",
];

export default {
  lesson: "4bdf5283-0fdb-4ae1-ada4-b9ce49bb73ea",
  pages: [
    {
      key: "eres-o-estas",
      title: "¿Cómo eres? ¿Cómo estás?",
      description: "",
      slide: true,
      vocab: [
        ["¿Cómo eres?", "Cum ești? (ca persoană)", "What are you like?"], ["¿Cómo estás?", "Ce mai faci? / Cum te simți?", "How are you?"],
        ["simpático / simpática", "simpatic / simpatică, de treabă", "nice, friendly"], ["siempre", "mereu, întotdeauna", "always"],
      ],
      rows: [
        [
          group([[img("como-eres", "Martin pregunta: «¿Cómo eres?». Paula responde: «Soy simpática»")], ["## ser\nSiempre: **soy** simpática."]]),
          group([[img("como-estas", "Martin pregunta: «¿Cómo estás?». Paula responde: «Estoy cansada»")], ["## estar\nHoy: **estoy** cansada."]]),
        ],
      ],
    },
    {
      key: "siempre-o-hoy",
      title: "¿Siempre o hoy?",
      description: "",
      slide: true,
      vocab: [["siempre", "mereu, întotdeauna", "always"], ["hoy", "azi", "today"], ["alto / alta", "înalt / înaltă", "tall"]],
      rows: [
        [
          group([[img("siempre-alto", "Martin por la mañana, por la tarde y por la noche: siempre alto")], ["### Siempre\nMartin **es** alto."]]),
          group([[img("hoy-cambia", "Martin por la mañana, contento; por la tarde, nervioso; por la noche, cansado")], ["### Hoy\nMartin **está** contento, nervioso, cansado…"]]),
        ],
      ],
    },
    {
      key: "soy-eres-es",
      title: "Yo, tú, Paula",
      description: "",
      slide: true,
      vocab: [
        ["yo soy / yo estoy", "eu sunt", "I am"], ["tú eres / tú estás", "tu ești", "you are"], ["Paula es / Paula está", "Paula este", "Paula is"],
        ["ser", "a fi (mereu)", "to be (always)"], ["estar", "a fi, a se simți (acum)", "to be (now)"],
      ],
      rows: [
        [
          group([["## ser · siempre"], [pic("ser-simpatica"), "yo **soy**\ntú **eres**\nPaula **es**"]]),
          group([["## estar · hoy"], [pic("estar-cansada"), "yo **estoy**\ntú **estás**\nPaula **está**"]]),
        ],
      ],
    },
    {
      key: "como-es",
      title: "¿Cómo es?",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["¿Cómo es?", "Cum este? (ca persoană)", "What is he / she like?"], ["alto / alta", "înalt / înaltă", "tall"], ["bajo / baja", "scund / scundă", "short"],
        ["joven", "tânăr / tânără", "young"], ["mayor", "în vârstă", "old, elderly"], ["simpático / simpática", "simpatic / simpatică, de treabă", "nice, friendly"],
        ["tímido / tímida", "timid / timidă", "shy"], ["divertido / divertida", "amuzant / amuzantă", "fun, funny"], ["trabajador / trabajadora", "muncitor / muncitoare, harnic(ă)", "hard-working"],
      ],
      rows: [
        [flip("ser-alto", "Es…", "alto · alta"), flip("ser-baja", "Es…", "bajo · baja"), flip("ser-joven", "Es…", "joven · joven"), flip("ser-mayor", "Es…", "mayor · mayor")],
        [flip("ser-simpatica", "Es…", "simpático · simpática"), flip("ser-timido", "Es…", "tímido · tímida"), flip("ser-divertido", "Es…", "divertido · divertida"), flip("ser-trabajadora", "Es…", "trabajador · trabajadora")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["ser-timido", "ser-alto", "ser-mayor", "ser-trabajadora"].map(pic),
        ["ser-joven", "ser-simpatica", "ser-baja", "ser-divertido"].map(pic),
        ["mayor", "baja", "divertido", "tímido"].map((w) => word(w)),
        ["simpática", "alto", "trabajadora", "joven"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["ser-timido", "tímido"], ["ser-alto", "alto"], ["ser-mayor", "mayor"], ["ser-trabajadora", "trabajadora"],
              ["ser-joven", "joven"], ["ser-simpatica", "simpática"], ["ser-baja", "baja"], ["ser-divertido", "divertido"],
            ],
            explanation: "¡Muy bien! Martin es alto y divertido. Paula es simpática y trabajadora.",
          }),
        ],
      ],
    },
    {
      key: "clasifica",
      title: "¿Es o está?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [group([["### Siempre: Martin es…"], [pic("ser-alto")]], { id: "g-es" }), group([["### Hoy: Martin está…"], [pic("estar-contento")]], { id: "g-esta" })],
        ["alto", "cansado", "divertido", "enfermo", "simpático"].map((w) => word(w)),
        ["enfadado", "joven", "contento", "trabajador", "bien"].map((w) => word(w)),
        [
          classify({
            prompt: "¿Martin es… o Martin está…?",
            categories: [["g-es", "alto", "divertido", "simpático", "joven", "trabajador"], ["g-esta", "cansado", "enfermo", "enfadado", "contento", "bien"]],
            explanation: "¡Genial! Martin es así siempre: alto, divertido… Y hoy está así: contento, cansado…",
          }),
        ],
      ],
    },
    {
      key: "elige",
      title: "Mira y elige",
      description: "¿Es o está? Elige la palabra que falta.",
      rows: [
        ...askRow([
          ["e1", "estar-enfadada", "Paula ___ enfadada.", ["está", "es"], [1, 0], "Hoy Paula está enfadada. No está enfadada siempre."],
          ["e2", "ser-mayor", "El abuelo ___ mayor.", ["es", "está"], [0, 1], "El abuelo tiene 90 años: es mayor."],
          ["e3", "ser-timido", "El chico ___ tímido.", ["es", "está"], [1, 0], "El chico es así siempre: es tímido."],
        ]),
        ...askRow([
          ["e4", "estar-enfermo", "Martin ___ enfermo.", ["está", "es"], [0, 1], "Hoy Martin está enfermo. Mañana, no."],
          ["e5", "ser-trabajadora", "Paula ___ trabajadora.", ["es", "está"], [0, 1], "Paula es así siempre: es trabajadora."],
          ["e6", "estar-cansada", "Paula ___ cansada.", ["está", "es"], [1, 0], "Es de noche y Paula está cansada."],
        ]),
      ],
      vocab: [["el chico", "băiatul, tânărul", "the boy, the young man"]],
    },
    {
      key: "que-pregunta-es",
      title: "¿Qué pregunta es?",
      description: "Mira la respuesta y elige la pregunta.",
      rows: [
        ...askRow([
          ["p1", "como-eres-paula-q", "", ["¿Cómo eres?", "¿Cómo estás?"], [0, 1], "«Soy…» responde a «¿Cómo eres?»."],
          ["p2", "como-estas-martin-q", "", ["¿Cómo estás?", "¿Cómo eres?"], [1, 0], "«Estoy…» responde a «¿Cómo estás?»."],
        ]),
        ...askRow([
          ["p3", "como-estas-paula-q", "", ["¿Cómo estás?", "¿Cómo eres?"], [0, 1], "Paula habla de hoy: «¿Cómo estás?» → «Estoy cansada»."],
          ["p4", "como-eres-martin-q", "", ["¿Cómo eres?", "¿Cómo estás?"], [1, 0], "Martin es así siempre: «¿Cómo eres?» → «Soy divertido»."],
        ]),
      ],
    },
    {
      key: "pregunta-y-respuesta",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      rows: [
        [
          group([[word("¿Cómo eres?")], [word("¿Cómo estás?")], [word("¿Cómo es Martin?")], [word("¿Cómo está Martin?")], [word("¿Cómo es tu abuela?")]]),
          group([[slate("Está enfermo.")], [slate("Soy tímida.")], [slate("Es mayor y simpática.")], [slate("Estoy muy bien, gracias.")], [slate("Es alto y divertido.")]]),
        ],
        [
          match({
            pairs: [
              ["¿Cómo eres?", "Soy tímida."], ["¿Cómo estás?", "Estoy muy bien, gracias."], ["¿Cómo es Martin?", "Es alto y divertido."],
              ["¿Cómo está Martin?", "Está enfermo."], ["¿Cómo es tu abuela?", "Es mayor y simpática."],
            ],
            explanation: "¡Perfecto! eres → soy, estás → estoy, es → es, está → está.",
          }),
        ],
      ],
    },
    {
      key: "pero-hoy",
      title: "Es así, pero hoy…",
      description: "Mira los dos dibujos y arrastra la palabra que falta.",
      vocab: [["pero", "dar", "but"], ["así", "așa, astfel", "like this"]],
      rows: [
        ...[
          [["ser-divertido", "estar-triste-martin", "Martin es ___, pero hoy está triste.", "b1"], ["ser-simpatica", "estar-enfadada", "Paula es simpática, pero hoy está ___.", "b2"]],
          [["ser-trabajadora", "estar-cansada", "Paula es ___, pero hoy está cansada.", "b3"], ["ser-alto", "estar-enfermo", "Martin es alto, pero hoy está ___.", "b4"]],
        ].map((row) => row.map(([a, b, text, id]) => group([[pic(a), pic(b)], [box(text, { id })]]))),
        [group([["enfermo", "trabajadora", "enfadada", "divertido"].map((w) => word(w))])],
        [
          drag({
            items: ["enfermo", "trabajadora", "enfadada", "divertido"],
            targets: [["b1", "divertido"], ["b2", "enfadada"], ["b3", "trabajadora"], ["b4", "enfermo"]],
            explanation: "¡Muy bien! «Es» para siempre y «está» para hoy.",
          }),
        ],
      ],
    },
    {
      key: "conversacion",
      title: "¿Cómo es tu prima?",
      description: "Paula pregunta y Martin responde. Ordena las frases.",
      vocab: [["¡Qué bien!", "Ce bine!", "Great!"]],
      rows: [
        [pic("paula"), pic("martin")],
        ...[3, 0, 5, 2, 1, 4].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Genial! Primero «¿Cómo estás hoy?» y después «¿Cómo es tu prima?»." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Escribe soy, eres, es, estoy, estás o está.",
      rows: [
        ...[
          [["ser-joven", "El primo ___ joven."], ["estar-contento", "Martin ___ contento."], ["ser-baja", "La mujer ___ baja."], ["estar-triste-martin", "Hoy Martin ___ triste."]],
          [["ser-divertido", "— Yo ___ divertido."], ["estar-cansada", "— Yo ___ cansada."], ["paula", "— Martin, ¿cómo ___ hoy?"], ["martin", "— Paula, tú ___ muy simpática."]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-ser-joven", "es"], ["w-estar-contento", "está"], ["w-ser-baja", "es"], ["w-estar-triste-martin", "está"],
              ["w-ser-divertido", "soy"], ["w-estar-cansada", "estoy"], ["w-paula", "estás"], ["w-martin", "eres"],
            ],
            explanation: "¡Perfecto! Siempre: soy, eres, es. Hoy: estoy, estás, está.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Paula habla de Paula y de Martin.",
      rows: [
        [pic("paula"), pic("martin")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Soy trabajadora", "Hoy soy cansada", "Martin está alto", "Martin es divertido", "Hoy Martin está enfermo", "Estoy simpática siempre"],
            errors: { "Hoy soy cansada": "Hoy estoy cansada", "Martin está alto": "Martin es alto", "Estoy simpática siempre": "Soy simpática siempre" },
            explanation: "Cansada, hoy → estoy. Alto y simpática, siempre → es, soy.",
          }),
        ],
        ["Soy trabajadora", "Hoy soy cansada"].map(slate),
        ["Martin está alto", "Martin es divertido"].map(slate),
        ["Hoy Martin está enfermo", "Estoy simpática siempre"].map(slate),
      ],
    },
  ],
};

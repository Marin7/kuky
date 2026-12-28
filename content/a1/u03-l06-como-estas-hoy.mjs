// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 6: ¿Cómo estás hoy? — Decir cómo estás: bien o mal, contento, triste, cansado…
import { img, btn, box, group, card, choice, drag, match, sort, classify, blanks, findErrors } from "../lib/blocks.mjs";

// estar-<x>: Martin (-o) or Paula (-a) in one mood, no words. The alt text describes the face without using the word.
const LOOK = {
  contento: "se ríe; al lado, el sol y dos corazones", triste: "llora; al lado, la lluvia",
  cansado: "abre la boca y cierra los ojos; al lado, la luna", enfadado: "está rojo; al lado, dos rayos",
  nervioso: "abre mucho los ojos y suda", enfermo: "tiene un termómetro en la boca; al lado, un jarabe",
};
const martin = (x) => img(x === "triste" ? "estar-triste-martin" : `estar-${x}`, `Martin ${LOOK[x]}`);
const paula = (x) => img(x === "triste" ? "estar-triste-paula" : `estar-${x.replace(/o$/, "a")}`, `Paula ${LOOK[x].replace("rojo", "roja")}`);
const both = (x, words) => group([[martin(x), paula(x)], [`### ${words}`]]);
const mug = (name, alt, words) => group([[img(`cara-${name}`, alt)], [`### ${words}`]]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (pic, back) => card({ img: pic.image, alt: pic.alt }, back, { color: "blue" });

export default {
  lesson: "331ea6ee-b645-4e88-bfb9-c7fa1c7bc13d",
  pages: [
    {
      key: "como-estas-hoy",
      title: "¿Cómo estás hoy?",
      description: "",
      slide: true,
      vocab: [
        ["hoy", "azi", "today"],
        ["Estoy muy bien", "Sunt foarte bine", "I am very well"],
        ["Estoy bien", "Sunt bine", "I am well"],
        ["Estoy regular", "Sunt așa și așa", "I am so-so"],
        ["Estoy mal", "Mi-e rău / Nu sunt bine", "I am not well"],
      ],
      rows: [
        ["## — ¿Cómo estás hoy?"],
        [
          mug("muy-bien", "Una cara verde muy contenta", "Estoy **muy bien**."),
          mug("bien", "Una cara amarilla que sonríe", "Estoy **bien**."),
          mug("regular", "Una cara naranja seria", "Estoy **regular**."),
          mug("mal", "Una cara roja triste", "Estoy **mal**."),
        ],
      ],
    },
    {
      key: "contento-contenta",
      title: "¿Contento o contenta?",
      description: "Martin está contento. Paula está contenta.",
      vocab: [
        ["contento / contenta", "bucuros / bucuroasă", "happy"],
        ["triste", "trist / tristă", "sad"],
        ["cansado / cansada", "obosit / obosită", "tired"],
        ["enfadado / enfadada", "supărat / supărată, nervos", "angry"],
        ["nervioso / nerviosa", "agitat / agitată, cu emoții", "nervous"],
        ["enfermo / enferma", "bolnav / bolnavă", "ill"],
      ],
      rows: [
        [both("contento", "content**o** · content**a**"), both("cansado", "cansad**o** · cansad**a**"), both("enfermo", "enferm**o** · enferm**a**")],
        [both("enfadado", "enfadad**o** · enfadad**a**"), both("nervioso", "nervios**o** · nervios**a**"), both("triste", "trist**e** · trist**e**")],
      ],
    },
    {
      key: "estoy-estas-esta",
      title: "Estoy, estás, está",
      description: "",
      slide: true,
      vocab: [
        ["estar", "a fi, a se simți (acum)", "to be (now)"],
        ["yo estoy", "eu sunt", "I am"],
        ["tú estás", "tu ești", "you are"],
        ["Paula está", "Paula este", "Paula is"],
      ],
      rows: [
        [
          group([[paula("contento")], ["### Yo **estoy**\n— Estoy contenta."]]),
          group([[img("hola-q", "Paula y Martin se saludan con la mano")], ["### Tú **estás**\n— ¿Cómo estás, Martin?"]]),
          group([[martin("cansado")], ["### Martin **está**\nMartin está cansado."]]),
        ],
      ],
    },
    {
      key: "tarjetas",
      title: "¿Cómo está?",
      description: "Mira el dibujo y di la frase. Después, toca la tarjeta.",
      rows: [
        [flip(paula("cansado"), "Paula está cansada."), flip(martin("contento"), "Martin está contento."), flip(paula("triste"), "Paula está triste.")],
        [flip(martin("nervioso"), "Martin está nervioso."), flip(paula("enfermo"), "Paula está enferma."), flip(martin("enfadado"), "Martin está enfadado.")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        [martin("enfermo"), paula("contento"), martin("triste")],
        [paula("enfadado"), martin("cansado"), paula("nervioso")],
        [word("cansado"), word("nerviosa"), word("enfermo")],
        [word("triste"), word("enfadada"), word("contenta")],
        [
          match({
            pairs: [
              ["estar-enfermo", "enfermo"], ["estar-contenta", "contenta"], ["estar-triste-martin", "triste"],
              ["estar-enfadada", "enfadada"], ["estar-cansado", "cansado"], ["estar-nerviosa", "nerviosa"],
            ],
            explanation: "¡Muy bien! Ya sabes decir cómo están Paula y Martin.",
          }),
        ],
      ],
    },
    {
      key: "martin-o-paula",
      title: "¿Martin o Paula?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [
          group([["### Martin está…"], [img("martin", "Martin, un chico con barba que sonríe")]], { id: "g-martin" }),
          group([["### Paula está…"], [img("paula", "Paula, la profesora, sonríe")]], { id: "g-paula" }),
          group([["### Martin o Paula"], [img("hola-q", "Paula y Martin se saludan con la mano")]], { id: "g-dos" }),
        ],
        [word("cansada"), word("triste"), word("nervioso")],
        [word("bien"), word("enfermo"), word("enfadada")],
        [word("contento"), word("nerviosa"), word("mal")],
        [
          classify({
            prompt: "¿Martin, Paula o los dos?",
            categories: [["g-martin", "nervioso", "enfermo", "contento"], ["g-paula", "cansada", "enfadada", "nerviosa"], ["g-dos", "triste", "bien", "mal"]],
            explanation: "Con «-o» hablamos de Martin y con «-a», de Paula. «Triste», «bien» y «mal» no cambian.",
          }),
        ],
      ],
    },
    {
      key: "que-falta",
      title: "¿Estoy, estás o está?",
      description: "Arrastra la palabra que falta.",
      rows: [
        [
          group([[img("hola-q", "Paula y Martin se saludan con la mano")], [box("— Martin, ¿cómo ___ hoy?")]]),
          group([[martin("enfermo")], [box("— Yo ___ mal.")]]),
          group([[paula("nervioso")], [box("Paula ___ nerviosa.")]]),
        ],
        [group([[btn("está"), btn("soy"), btn("estás"), btn("eres"), btn("estoy")]])],
        [
          drag({
            items: ["está", "soy", "estás", "eres", "estoy"],
            targets: [["— Martin, ¿cómo ___ hoy?", "estás"], ["— Yo ___ mal.", "estoy"], ["Paula ___ nerviosa.", "está"]],
            explanation: "¡Perfecto! Yo estoy, tú estás, Paula está. Para decir cómo estás hoy, no usamos «soy».",
          }),
        ],
      ],
    },
    {
      key: "elige",
      title: "Mira y elige",
      description: "Elige la respuesta correcta.",
      rows: [
        [paula("cansado")],
        ...choice("¿Cómo está Paula?", ["Está contenta.", "*Está cansada.", "Está cansado."], "Paula es una mujer: está cansada."),
        [martin("nervioso")],
        ...choice("¿Cómo está Martin?", ["*Está nervioso.", "Está enfermo.", "Es nervioso."], "Hoy Martin está nervioso. Para hoy usamos «está»."),
        [img("cara-regular", "Una cara naranja seria")],
        ...choice("¿Cómo estás?", ["Muy bien, gracias.", "Soy regular.", "*Estoy regular."], "Ni bien ni mal: «Estoy regular»."),
      ],
    },
    {
      key: "conversacion",
      title: "Una conversación",
      description: "Pon la conversación en orden.",
      vocab: [["pero", "dar", "but"]],
      rows: [
        [paula("cansado"), martin("enfermo")],
        [btn("— Estoy bien, pero estoy cansada.")],
        [btn("— ¡Hasta luego, Paula!")],
        [btn("— ¡Hola, Martin! ¿Cómo estás hoy?")],
        [btn("— ¡Adiós, Martin!")],
        [btn("— Estoy mal. Estoy enfermo. ¿Y tú?")],
        [
          sort({
            items: ["— ¡Hola, Martin! ¿Cómo estás hoy?", "— Estoy mal. Estoy enfermo. ¿Y tú?", "— Estoy bien, pero estoy cansada.", "— ¡Hasta luego, Paula!", "— ¡Adiós, Martin!"],
            explanation: "¡Muy bien! Primero saludamos, después preguntamos «¿Cómo estás?» y al final nos despedimos.",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "¿Cómo está? Mira el dibujo y escribe.",
      rows: [
        [
          group([[martin("contento")], [box("Martin está ___.", { id: "b-contento" })]]),
          group([[paula("enfermo")], [box("Paula está ___.", { id: "b-enferma" })]]),
          group([[martin("triste")], [box("Martin está ___.", { id: "b-triste" })]]),
        ],
        [
          group([[paula("enfadado")], [box("Paula está ___.", { id: "b-enfadada" })]]),
          group([[martin("cansado")], [box("Martin está ___.", { id: "b-cansado" })]]),
          group([[paula("nervioso")], [box("Paula está ___.", { id: "b-nerviosa" })]]),
        ],
        [
          blanks({
            blanks: [["b-contento", "contento"], ["b-enferma", "enferma"], ["b-triste", "triste"], ["b-enfadada", "enfadada"], ["b-cansado", "cansado"], ["b-nerviosa", "nerviosa"]],
            explanation: "¡Genial! Martin: contento, cansado. Paula: enferma, enfadada, nerviosa. Y «triste» es igual para los dos.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [martin("contento"), paula("cansado")],
        ["### Martin dice:"],
        [
          findErrors({
            prompt: "Toca las dos palabras que están mal.",
            items: ["Hoy", "soy", "bien.", "Paula", "está", "cansado."],
            errors: { soy: "estoy", "cansado.": "cansada." },
            explanation: "Para decir cómo estás, usamos «estoy»: hoy estoy bien. Y Paula es una mujer: está cansada.",
          }),
        ],
        ["Hoy", "soy", "bien."].map(slate),
        ["Paula", "está", "cansado."].map(slate),
      ],
    },
  ],
};

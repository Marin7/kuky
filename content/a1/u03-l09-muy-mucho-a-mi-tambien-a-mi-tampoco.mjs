// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 9: Muy/mucho, a mí también/a mí tampoco — Decir cuánto te gusta algo y si estás de acuerdo.
import { img, btn, box, group, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "ser-alto": "Martin al lado de una puerta pequeña", "estar-cansada": "Paula abre la boca y cierra los ojos; al lado, la luna", "cara-muy-bien": "Una cara verde muy contenta",
  "ser-simpatica": "Paula sonríe y ayuda a una mujer con un mapa; dos corazones", "ser-mayor": "Un hombre con el pelo gris y una tarta: 90 años", "ser-divertido": "Martin con un gorro de fiesta y una nariz roja",
  "estar-nervioso": "Martin abre mucho los ojos y suda", "gusto-mucho": "Martin, muy contento, piensa en un queso; tres corazones", "verbo-viajar": "Una mujer con una maleta; en el cielo, un avión", "verbo-dormir": "Un chico en la cama, por la noche",
  "mucho-queso": "Nueve trozos amarillos con agujeros", "mucho-cafe": "Nueve tazas", "mucho-helado": "Nueve conos con bolas de colores", "mucha-paella": "Nueve platos de arroz con gambas", "mucha-musica": "Nueve notas",
  "muchos-gatos": "Muchos animales grises y naranjas", "muchos-libros": "Nueve objetos verdes con páginas", "muchas-naranjas": "Muchas frutas de color naranja", "muchas-maletas": "Nueve cosas de colores para viajar",
  "acuerdo-tambien-q": "Martin: «Me gusta el café». Paula: «…». Dos corazones", "acuerdo-tampoco-q": "Martin: «No me gusta el helado». Paula: «…». Dos corazones con una cruz",
  "acuerdo-si-q": "Martin: «No me gusta la playa». Paula: «…». Paula tiene un corazón", "acuerdo-no-q": "Martin: «Me gusta el queso». Paula: «…». Paula tiene un corazón con una cruz",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const TALK = [
  "— Martin, ¿te gusta el café?", "— Sí, me gusta mucho el café. ¿Y a ti?", "— A mí también. ¿Y te gusta el helado?",
  "— No, no me gusta el helado. ¿Y a ti?", "— A mí tampoco. ¿Y los churros?", "— ¡Los churros, sí! Me gustan mucho.",
];

export default {
  lesson: "8b21ce7d-f330-4f16-acc3-68db4c4464ef",
  pages: [
    {
      key: "muy",
      title: "Muy",
      description: "",
      slide: true,
      vocab: [["muy", "foarte", "very"], ["muy alto", "foarte înalt", "very tall"], ["muy cansada", "foarte obosită", "very tired"], ["muy bien", "foarte bine", "very well"]],
      rows: [
        [
          group([[pic("ser-alto")], ["### Martin es **muy** alto."]]),
          group([[pic("estar-cansada")], ["### Paula está **muy** cansada."]]),
          group([[pic("cara-muy-bien")], ["### Estoy **muy** bien."]]),
        ],
        ["**muy** + alto, cansada, simpático, bien… «Muy» no cambia."],
      ],
    },
    {
      key: "mucho",
      title: "Mucho",
      description: "",
      slide: true,
      vocab: [["mucho", "mult", "a lot"], ["Me gusta mucho", "Îmi place mult", "I like it a lot"], ["viajar", "a călători", "to travel"]],
      rows: [
        [
          group([[pic("gusto-mucho")], ["### Me gusta **mucho** el queso."]]),
          group([[pic("verbo-viajar")], ["### Me gusta **mucho** viajar."]]),
        ],
        ["me gusta + **mucho**"],
      ],
    },
    {
      key: "mucho-mucha",
      title: "Mucho, mucha, muchos, muchas",
      description: "",
      slide: true,
      vocab: [["mucho queso", "multă brânză", "a lot of cheese"], ["mucha paella", "multă paella", "a lot of paella"], ["muchos gatos", "multe pisici", "many cats"], ["muchas naranjas", "multe portocale", "many oranges"]],
      rows: [
        [
          group([[pic("mucho-queso")], ["### much**o** queso\n**el** queso"]]),
          group([[pic("mucha-paella")], ["### much**a** paella\n**la** paella"]]),
          group([[pic("muchos-gatos")], ["### much**os** gatos\n**los** gatos"]]),
          group([[pic("muchas-naranjas")], ["### much**as** naranjas\n**las** naranjas"]]),
        ],
      ],
    },
    {
      key: "muy-o-mucho",
      title: "¿Muy o mucho?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [group([["### muy…"]], { id: "g-muy" }), group([["### mucho…"]], { id: "g-mucho" })],
        ["alto", "café", "simpática", "queso"].map((w) => word(w)),
        ["helado", "bien", "cansado", "equipaje"].map((w) => word(w)),
        [
          classify({
            categories: [["g-muy", "alto", "simpática", "bien", "cansado"], ["g-mucho", "café", "queso", "helado", "equipaje"]],
            explanation: "¡Muy bien! Muy alto, muy bien. Pero con una cosa: mucho café, mucho equipaje.",
          }),
        ],
      ],
      vocab: [["el equipaje", "bagajul", "the luggage"]],
    },
    {
      key: "que-palabra-falta",
      title: "¿Mucho, mucha, muchos, muchas?",
      description: "Arrastra la palabra a su dibujo.",
      vocab: [["la música", "muzica", "music"], ["la maleta", "valiza", "the suitcase"]],
      rows: [
        [["mucho-cafe", "___ café"], ["mucha-musica", "___ música"], ["muchos-libros", "___ libros"], ["muchas-maletas", "___ maletas"]].map(([x, t]) => group([[pic(x)], [box(t, { id: `m-${x}` })]])),
        [group([["muchos", "mucha", "muchas", "mucho"].map((w) => word(w))])],
        [
          drag({
            items: ["muchos", "mucha", "muchas", "mucho"],
            targets: [["m-mucho-cafe", "mucho"], ["m-mucha-musica", "mucha"], ["m-muchos-libros", "muchos"], ["m-muchas-maletas", "muchas"]],
            explanation: "¡Genial! El café: mucho. La música: mucha. Los libros: muchos. Las maletas: muchas.",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "¿Qué palabra es correcta?",
      vocab: [["hay", "este, sunt", "there is, there are"]],
      rows: [
        ...askRow([
          ["q1", [[pic("ser-simpatica")], ["Paula es ___ simpática."]], ["muy", "mucha", "mucho"], [1, 0, 2], "«Simpática» dice cómo es Paula: muy simpática."],
          ["q2", [[pic("muchas-naranjas")], ["Hay ___ naranjas."]], ["muchas", "muy", "muchos"], [2, 1, 0], "Las naranjas: muchas naranjas."],
          ["q3", [[pic("verbo-dormir")], ["Me gusta ___ dormir."]], ["mucho", "muy", "mucha"], [0, 1, 2], "Con «me gusta», siempre mucho."],
        ]),
        ...askRow([
          ["q4", [[pic("ser-mayor")], ["Mi abuelo es ___ mayor."]], ["muy", "mucho", "muchos"], [1, 2, 0], "«Mayor» dice cómo es: muy mayor."],
          ["q5", [[pic("mucho-helado")], ["Hay ___ helado."]], ["mucho", "muy", "muchas"], [2, 0, 1], "El helado: mucho helado."],
          ["q6", [[pic("estar-nervioso")], ["Martin está ___ nervioso."]], ["muy", "mucho", "mucha"], [0, 2, 1], "«Nervioso» dice cómo está: muy nervioso."],
        ]),
      ],
    },
    {
      key: "tambien-tampoco",
      title: "A mí también, a mí tampoco",
      description: "",
      vocab: [
        ["A mí también", "Și mie", "Me too"], ["A mí tampoco", "Nici mie", "Me neither"], ["A mí sí", "Mie da", "I do"], ["A mí no", "Mie nu", "I don't"],
        ["igual", "la fel", "the same"], ["diferente", "diferit", "different"],
      ],
      rows: [
        [
          group([[img("acuerdo-tambien", "Paula: «Me gusta el café». Martin: «A mí también». Dos corazones")], ["### Igual\nsí + sí = **a mí también**"]]),
          group([[img("acuerdo-tampoco", "Paula: «No me gusta el helado». Martin: «A mí tampoco». Dos corazones con una cruz")], ["### Igual\nno + no = **a mí tampoco**"]]),
        ],
        [
          group([[img("acuerdo-no", "Paula: «Me gusta la playa». Martin: «A mí no». Martin tiene un corazón con una cruz")], ["### Diferente\nsí + no = **a mí no**"]]),
          group([[img("acuerdo-si", "Paula: «No me gusta el queso». Martin: «A mí sí». Martin tiene un corazón")], ["### Diferente\nno + sí = **a mí sí**"]]),
        ],
      ],
    },
    {
      key: "que-dice-paula",
      title: "¿Qué dice Paula?",
      description: "Mira los corazones y elige la respuesta de Paula.",
      vocab: [["la respuesta", "răspunsul", "the answer"], ["dice", "spune", "says"]],
      rows: [
        ...askRow([
          ["r1", [[pic("acuerdo-tambien-q")]], ["A mí también.", "A mí tampoco.", "A mí no."], [1, 0, 2], "Dos corazones: a Martin sí y a Paula también."],
          ["r2", [[pic("acuerdo-tampoco-q")]], ["A mí tampoco.", "A mí también.", "A mí sí."], [1, 2, 0], "Martin dice «no» y Paula también dice «no»: a mí tampoco."],
        ]),
        ...askRow([
          ["r3", [[pic("acuerdo-si-q")]], ["A mí sí.", "A mí tampoco.", "A mí no."], [2, 1, 0], "A Martin no le gusta la playa, pero a Paula sí."],
          ["r4", [[pic("acuerdo-no-q")]], ["A mí no.", "A mí también.", "A mí sí."], [0, 1, 2], "A Martin le gusta el queso, pero a Paula no."],
        ]),
      ],
    },
    {
      key: "igual",
      title: "¿También o tampoco?",
      description: "A ti, igual. ¿Qué dices? Arrastra cada frase a su grupo.",
      vocab: [["¿Qué dices?", "Ce spui?", "What do you say?"]],
      rows: [
        [group([["### A mí también"]], { id: "g-tambien" }), group([["### A mí tampoco"]], { id: "g-tampoco" })],
        ["Me gusta viajar.", "No me gusta cocinar.", "No me gusta el queso."].map((w) => word(w)),
        ["Me gustan los gatos.", "Me gusta mucho leer.", "No me gustan los museos."].map((w) => word(w)),
        [
          classify({
            categories: [["g-tambien", "Me gusta viajar.", "Me gustan los gatos.", "Me gusta mucho leer."], ["g-tampoco", "No me gusta cocinar.", "No me gusta el queso.", "No me gustan los museos."]],
            explanation: "¡Perfecto! La frase tiene «no» → tampoco. No tiene «no» → también.",
          }),
        ],
      ],
    },
    {
      key: "frase-y-respuesta",
      title: "Frase y respuesta",
      description: "Tú: 👍 = me gusta, 👎 = no me gusta. Une la frase y la respuesta.",
      rows: [
        [
          group([[word("Me gusta la música. 👍")], [word("No me gusta nadar. 👎")], [word("Me gusta bailar. 👎")], [word("No me gusta leer. 👍")]]),
          group([[slate("A mí no.")], [slate("A mí también.")], [slate("A mí sí.")], [slate("A mí tampoco.")]]),
        ],
        [
          match({
            pairs: [["Me gusta la música. 👍", "A mí también."], ["No me gusta nadar. 👎", "A mí tampoco."], ["Me gusta bailar. 👎", "A mí no."], ["No me gusta leer. 👍", "A mí sí."]],
            explanation: "¡Genial! Igual: también o tampoco. Diferente: a mí sí o a mí no.",
          }),
        ],
      ],
    },
    {
      key: "en-el-cafe",
      title: "En el café",
      description: "Paula habla con Martin. Ordena las frases.",
      vocab: [["¿Y a ti?", "Și ție?", "And you?"], ["los churros", "churros (gogoși spaniole)", "churros"]],
      rows: [
        [img("charla-cafe", "Paula y Martin en una mesa con dos cafés")],
        ...[2, 5, 0, 4, 1, 3].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! «Me gusta. ¿Y a ti?» → «A mí también»." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Escribe: muy, mucho, mucha, muchos, muchas, también o tampoco.",
      rows: [
        ...[
          [["ser-divertido", "Martin es ___ divertido."], ["muchos-gatos", "Hay ___ gatos."], ["gusto-mucho", "Me gusta ___ el queso."], ["muchas-maletas", "Hay ___ maletas."]],
          [["estar-cansada", "Estoy ___ cansada."], ["mucha-paella", "Hay ___ paella."], ["acuerdo-tambien-q", "— A mí ___."], ["acuerdo-tampoco-q", "— A mí ___."]],
        ].map((r) => r.map(([x, t]) => group([[pic(x)], [box(t, { id: `e-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["e-ser-divertido", "muy"], ["e-muchos-gatos", "muchos"], ["e-gusto-mucho", "mucho"], ["e-muchas-maletas", "muchas"],
              ["e-estar-cansada", "muy"], ["e-mucha-paella", "mucha"], ["e-acuerdo-tambien-q", "también"], ["e-acuerdo-tampoco-q", "tampoco"],
            ],
            explanation: "¡Perfecto! Muy divertido, muchos gatos, me gusta mucho.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira: ¿muy o mucho?",
      rows: [
        [pic("ser-simpatica"), pic("mucho-cafe"), pic("muchas-maletas")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Paula es mucho simpática", "Hay muchos libros", "Me gusta muy el café", "Martin es muy alto", "Hay mucho maletas", "Estoy muy bien"],
            errors: { "Paula es mucho simpática": "Paula es muy simpática", "Me gusta muy el café": "Me gusta mucho el café", "Hay mucho maletas": "Hay muchas maletas" },
            explanation: "Muy simpática. Me gusta mucho. Las maletas → muchas maletas.",
          }),
        ],
        ["Paula es mucho simpática", "Hay muchos libros"].map(slate),
        ["Me gusta muy el café", "Martin es muy alto"].map(slate),
        ["Hay mucho maletas", "Estoy muy bien"].map(slate),
      ],
    },
  ],
};

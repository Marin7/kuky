// A1 · Unidad 2 (Mi casa es tu casa) · Lección 7: Los posesivos — Mi, tu, su, mis, tus, sus: ¿de quién es?
import { img, btn, box, group, card, choice, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its possessive (it is the answer).
const ALT = {
  "cosa-libro": "Un objeto verde con páginas", "cosas-libro": "Tres veces el mismo dibujo: un objeto verde con páginas",
  "cosa-llave": "Un objeto de metal para abrir puertas", "cosas-llave": "Tres veces el mismo dibujo: un objeto de metal para abrir puertas",
  "cosa-maleta": "Equipaje rojo para viajar", "cosas-maleta": "Tres veces el mismo dibujo: equipaje rojo para viajar",
  "cosa-foto": "Una imagen de montañas", "cosas-foto": "Tres veces el mismo dibujo: una imagen de montañas",
  "cosa-mapa": "Un papel con una ruta y una marca roja", "cosa-telefono": "Una pantalla con iconos", "cosa-casa": "Un edificio pequeño con techo rojo",
  "familia-hermano": "Un chico con el pelo negro y camiseta verde", "familia-hermana": "Una chica con coleta y camiseta amarilla",
  "familia-abuelo": "Un hombre mayor con gafas y bigote gris", "familia-abuela": "Una mujer mayor con el pelo gris",
  paula: "Paula, la profesora, sonríe", martin: "Martin, un chico con barba que sonríe", chica: "Chica, gris y con ojos verdes",
  "posesivo-mi-libro-q": "Martin habla; a su lado hay un libro", "posesivo-tu-telefono-q": "Martin habla con Paula; Paula tiene un teléfono",
  "posesivo-su-mapa-q": "Paula habla con Chica; lejos, Martin tiene un mapa", "posesivo-mis-fotos-q": "Paula habla; a su lado hay tres fotos",
  "posesivo-tus-llaves-q": "Paula habla con Martin; Martin tiene tres llaves", "posesivo-sus-libros-q": "Martin habla con Chica; lejos, Paula tiene tres libros",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// One framed picture with its three answers ("*" marks the right one).
const ASK = {
  "mi-libro": [["*mi", "tu", "su"], "El libro es de Martin y Martin habla: «mi libro»."],
  "tu-telefono": [["mi", "*tu", "su"], "Martin habla con Paula y el teléfono es de Paula: «tu teléfono»."],
  "su-mapa": [["mi", "tu", "*su"], "Paula habla con Chica y el mapa es de Martin: «su mapa»."],
  "mis-fotos": [["mi", "*mis", "sus"], "Paula habla de sus tres fotos: «mis fotos»."],
  "tus-llaves": [["mis", "tu", "*tus"], "Paula habla con Martin y las tres llaves son de Martin: «tus llaves»."],
  "sus-libros": [["*sus", "tus", "su"], "Martin habla con Chica y los tres libros son de Paula: «sus libros»."],
};
const askRows = (keys) => [
  keys.map((k) => group([[pic(`posesivo-${k}-q`)], ASK[k][0].map((a, i) => word(a.replace("*", ""), { id: `q-${k}-${i}` }))])),
  keys.map((k) => question({ answers: ASK[k][0].map((_, i) => `q-${k}-${i}`), correct: `q-${k}-${ASK[k][0].findIndex((a) => a.startsWith("*"))}`, explanation: ASK[k][1] })),
];

const TALK = [
  "— Perdona, Martin. ¿Es tu maleta?", "— No, no es mi maleta. Mi maleta es pequeña.", "— ¿Y de quién es la maleta grande?",
  "— Es de Paula. Es su maleta.", "— ¿Y las llaves? ¿Son tus llaves?", "— ¡Sí, son mis llaves! ¡Gracias!",
];

export default {
  lesson: "69f3d84f-3f1c-48fa-990a-6e123c23f0de",
  pages: [
    {
      key: "mi-tu-su",
      title: "¿De quién es la maleta?",
      description: "",
      slide: true,
      vocab: [
        ["mi maleta", "valiza mea", "my suitcase"], ["tu maleta", "valiza ta", "your suitcase"], ["su maleta", "valiza lui / valiza ei", "his / her suitcase"],
        ["¿De quién es?", "A cui este?", "Whose is it?"], ["Es de Martin", "Este a lui Martin", "It is Martin's"],
      ],
      rows: [
        [
          group([[img("posesivo-mi", "Paula al lado de una maleta dice: «Es mi maleta»")], ["## mi\nyo → **mi** maleta"]]),
          group([[img("posesivo-tu", "Paula habla con Martin, que tiene una maleta, y dice: «Es tu maleta»")], ["## tu\ntú → **tu** maleta"]]),
          group([[img("posesivo-su", "Paula habla con Chica; lejos, Martin tiene una maleta. Paula dice: «Es su maleta»")], ["## su\nMartin → **su** maleta"]]),
        ],
      ],
    },
    {
      key: "mis-tus-sus",
      title: "Uno o más: mi, mis",
      description: "",
      slide: true,
      vocab: [
        ["mis libros", "cărțile mele", "my books"], ["tus llaves", "cheile tale", "your keys"], ["sus fotos", "fotografiile lui / ei", "his / her photos"],
      ],
      rows: [
        [
          group([[pic("cosa-libro"), pic("cosas-libro")], ["### mi libro → mi**s** libro**s**"]]),
          group([[pic("cosa-llave"), pic("cosas-llave")], ["### tu llave → tu**s** llave**s**"]]),
          group([[pic("cosa-foto"), pic("cosas-foto")], ["### su foto → su**s** foto**s**"]]),
        ],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "",
      slide: true,
      vocab: [["la casa de Paula", "casa Paulei", "Paula's house"], ["mi casa", "casa mea", "my house"]],
      rows: [
        [
          group([[pic("familia-hermano"), pic("familia-hermana")], ["### Masculino = femenino\n**mi** hermano\n**mi** hermana"]]),
          group([[pic("martin"), pic("paula")], ["### Martin = Paula\nla casa de Martin → **su** casa\nla casa de Paula → **su** casa"]]),
          group([[pic("cosa-casa")], ["### Sin «el» y sin «la»\n✓ **mi** casa\n✗ la mi casa"]]),
        ],
      ],
    },
    {
      key: "de-paula-su",
      title: "Su maleta, sus libros",
      description: "Lee y di la frase con «su» o «sus». Después, toca la tarjeta.",
      rows: [
        [flip("cosa-maleta", "la maleta de Paula", "su maleta"), flip("cosas-libro", "los libros de Martin", "sus libros"), flip("cosa-telefono", "el teléfono de Martin", "su teléfono")],
        [flip("cosas-foto", "las fotos de Paula", "sus fotos"), flip("familia-abuela", "la abuela de Paula", "su abuela"), flip("cosas-llave", "las llaves de Martin", "sus llaves")],
      ],
    },
    {
      key: "mi-o-mis",
      title: "¿Mi o mis?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [group([["### Mi"]], { id: "g-mi" }), group([["### Mis"]], { id: "g-mis" })],
        [word("casa"), word("padres"), word("gata"), word("libros"), word("hermana")],
        [word("llaves"), word("abuelo"), word("maletas"), word("teléfono"), word("primos")],
        [
          classify({
            prompt: "¿Mi o mis?",
            categories: [["g-mi", "casa", "gata", "hermana", "abuelo", "teléfono"], ["g-mis", "padres", "libros", "llaves", "maletas", "primos"]],
            explanation: "¡Muy bien! Uno: «mi». Dos o más: «mis».",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "¿Mi, tu o su?",
      description: "¿Quién habla? ¿De quién es? Mira el dibujo y elige.",
      rows: [...askRows(["mi-libro", "tu-telefono", "su-mapa"]), ...askRows(["mis-fotos", "tus-llaves", "sus-libros"])],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "Lee y arrastra las palabras.",
      rows: [
        [
          group([[pic("cosa-mapa")], ["**Yo** tengo el mapa."], [box("Es ___ mapa.", { id: "d-mi" })]]),
          group([[pic("cosa-maleta")], ["**Tú** tienes la maleta."], [box("Es ___ maleta.", { id: "d-tu" })]]),
          group([[pic("cosa-telefono")], ["**Paula** tiene el teléfono."], [box("Es ___ teléfono.", { id: "d-su" })]]),
        ],
        [
          group([[pic("cosas-foto")], ["**Yo** tengo tres fotos."], [box("Son ___ fotos.", { id: "d-mis" })]]),
          group([[pic("cosas-llave")], ["**Tú** tienes tres llaves."], [box("Son ___ llaves.", { id: "d-tus" })]]),
          group([[pic("cosas-libro")], ["**Martin** tiene tres libros."], [box("Son ___ libros.", { id: "d-sus" })]]),
        ],
        [group([[word("sus"), word("mi"), word("tus"), word("su"), word("mis"), word("tu")]])],
        [
          drag({
            items: ["sus", "mi", "tus", "su", "mis", "tu"],
            targets: [["d-mi", "mi"], ["d-tu", "tu"], ["d-su", "su"], ["d-mis", "mis"], ["d-tus", "tus"], ["d-sus", "sus"]],
            explanation: "¡Perfecto! Yo → mi, mis. Tú → tu, tus. Paula o Martin → su, sus.",
          }),
        ],
      ],
    },
    {
      key: "pregunta-y-respuesta",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      vocab: [["¿Son tus llaves?", "Sunt cheile tale?", "Are they your keys?"]],
      rows: [
        [
          group([[word("¿Es tu maleta?")], [word("¿Son tus llaves?")], [word("¿Es la gata de Paula?")], [word("¿Son los libros de Martin?")], [word("¿Dónde vive tu hermano?")]]),
          group([[slate("Sí, son sus libros.")], [slate("Sí, es mi maleta.")], [slate("Mi hermano vive en Madrid.")], [slate("Sí, son mis llaves.")], [slate("Sí, es su gata.")]]),
        ],
        [
          match({
            pairs: [
              ["¿Es tu maleta?", "Sí, es mi maleta."], ["¿Son tus llaves?", "Sí, son mis llaves."], ["¿Es la gata de Paula?", "Sí, es su gata."],
              ["¿Son los libros de Martin?", "Sí, son sus libros."], ["¿Dónde vive tu hermano?", "Mi hermano vive en Madrid."],
            ],
            explanation: "¡Genial! Pregunta con «tu» → respuesta con «mi».",
          }),
        ],
      ],
    },
    {
      key: "quien-habla",
      title: "¿Quién habla?",
      description: "Mira las cosas de Paula y de Martin. ¿Quién dice la frase?",
      vocab: [["¿Quién habla?", "Cine vorbește?", "Who is speaking?"]],
      rows: [
        [img("posesivo-viaje", "Paula tiene una maleta grande y un mapa. Martin tiene una maleta pequeña y tres libros")],
        ...[
          ["1. «Mi maleta es pequeña.»", 1, "La maleta pequeña es de Martin. Martin dice «mi maleta»."],
          ["2. «Martin, ¿son tus libros?»", 0, "Paula habla con Martin: «tus libros»."],
          ["3. «Paula, tu maleta es grande.»", 1, "Martin habla con Paula: «tu maleta»."],
          ["4. «¿Dónde está mi mapa?»", 0, "El mapa es de Paula. Paula dice «mi mapa»."],
        ].map(([q, right, why]) => choice(q, ["Paula", "Martin"].map((n, i) => (i === right ? `*${n}` : n)), why)).flat(),
      ],
    },
    {
      key: "conversacion",
      title: "En el hotel",
      description: "El camarero pregunta y Martin responde. Ordena las frases.",
      rows: [
        [img("gente-camarero", "Un hombre con un café y un zumo"), pic("martin"), pic("cosa-maleta"), pic("cosas-llave")],
        ...[3, 0, 5, 2, 1, 4].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! «¿Es tu maleta?» → «No, no es mi maleta. Es su maleta»." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Escribe mi, tu, su, mis, tus o sus.",
      rows: [
        ...[
          [["yo", "chica", "gata"], ["tú", "cosas-maleta", "maletas"], ["Martin", "cosa-telefono", "teléfono"], ["Paula", "cosas-foto", "fotos"]],
          [["tú", "cosa-casa", "casa"], ["yo", "cosas-llave", "llaves"], ["Paula", "familia-abuelo", "abuelo"], ["Martin", "cosas-libro", "libros"]],
        ].map((row) => row.map(([who, x, w]) => group([[pic(x)], [`### ${who}`], [box(`___ ${w}`, { id: `e-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["e-chica", "mi"], ["e-cosas-maleta", "tus"], ["e-cosa-telefono", "su"], ["e-cosas-foto", "sus"],
              ["e-cosa-casa", "tu"], ["e-cosas-llave", "mis"], ["e-familia-abuelo", "su"], ["e-cosas-libro", "sus"],
            ],
            explanation: "¡Genial! Atención: «tú» (yo, tú) lleva tilde, pero «tu casa» no lleva tilde.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Martin habla de su familia y de sus cosas.",
      rows: [
        [pic("martin")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Mi casa es pequeña", "Mi padres viven en Rumanía", "La mi maleta es pequeña", "Mis libros están en la mesa", "Paula está en casa con su gata", "Paula vive con sus hermana"],
            errors: { "Mi padres viven en Rumanía": "Mis padres viven en Rumanía", "La mi maleta es pequeña": "Mi maleta es pequeña", "Paula vive con sus hermana": "Paula vive con su hermana" },
            explanation: "Mis padres (dos personas), mi maleta (sin «la») y su hermana (una persona).",
          }),
        ],
        ["Mi casa es pequeña", "Mi padres viven en Rumanía"].map(slate),
        ["La mi maleta es pequeña", "Mis libros están en la mesa"].map(slate),
        ["Paula está en casa con su gata", "Paula vive con sus hermana"].map(slate),
      ],
    },
  ],
};

// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 8: El verbo gustar — Me gusta, te gusta, le gusta: ¿qué te gusta?
import { img, btn, box, group, card, choice, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its word (it is the answer).
const ALT = {
  "comida-paella": "Arroz amarillo con gambas", "comida-churros": "Comida larga y dulce con azúcar", "comida-naranjas": "Tres frutas de color naranja", "comida-helado": "Tres bolas frías de colores",
  "verbo-viajar": "Una mujer con una maleta; en el cielo, un avión", "verbo-bailar": "Una mujer con un vestido rojo y notas de música", "verbo-leer": "Una mujer con un libro",
  "verbo-cocinar": "Un hombre con un gorro blanco en la cocina", "verbo-dormir": "Un chico en la cama, por la noche", "verbo-nadar": "Un hombre en el agua del mar",
  "cosa-playa": "Mar, arena y sol", "cosa-queso": "Un trozo amarillo con agujeros", "cosa-cancion": "Notas de música", "cosas-museo": "Tres veces el mismo dibujo: un edificio con columnas",
  "cosas-libro": "Tres veces el mismo dibujo: un objeto verde con páginas", "cuenta-gatos": "Unos animales grises", paula: "Paula, la profesora, sonríe", martin: "Martin, un chico con barba que sonríe",
  "gustar-me-museos-q": "Martin habla; a su lado, un museo y un corazón", "gustar-te-paella-q": "Martin pregunta a Paula; en el centro, una paella", "gustar-le-queso-q": "Paula habla con Chica; lejos, Martin con queso y un corazón",
  "gustar-me-churros-q": "Paula habla; a su lado, churros y un corazón", "gustar-te-naranjas-q": "Paula pregunta a Martin; en el centro, naranjas", "gustar-le-gatos-q": "Martin habla con Chica; lejos, Paula con dos gatos y un corazón",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back) => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// One framed picture with its three answers: me, te, le.
const ASK = {
  "me-museos": ["me", "Martin habla de Martin: «Me gustan los museos»."],
  "te-paella": ["te", "Martin pregunta a Paula: «¿Te gusta la paella?»."],
  "le-queso": ["le", "Paula habla de Martin: «A Martin le gusta el queso»."],
  "me-churros": ["me", "Paula habla de Paula: «Me gustan los churros»."],
  "te-naranjas": ["te", "Paula pregunta a Martin: «¿Te gustan las naranjas?»."],
  "le-gatos": ["le", "Martin habla de Paula: «A Paula le gustan los gatos»."],
};
const PRON = ["me", "te", "le"];
const askRows = (keys) => [
  keys.map((k) => group([[pic(`gustar-${k}-q`)], PRON.map((p) => word(p, { id: `q-${k}-${p}` }))])),
  keys.map((k) => question({ answers: PRON.map((p) => `q-${k}-${p}`), correct: `q-${k}-${ASK[k][0]}`, explanation: ASK[k][1] })),
];

const VERBS = ["viajar", "bailar", "leer", "cocinar", "dormir", "nadar"];
const TALK = [
  "— ¡Hola, Paula! ¿Te gusta viajar?", "— ¡Hola, Martin! Sí, me gusta mucho viajar.", "— ¿Y te gusta la playa?",
  "— Sí, me gusta mucho la playa. ¿Y a ti?", "— No, no me gusta la playa. Me gustan los museos.", "— ¿Te gustan los museos? ¡Madrid es tu ciudad!",
];

export default {
  lesson: "c707a06f-504b-47b4-a63f-1b23f113b9b7",
  pages: [
    {
      key: "me-te-le",
      title: "¿Te gusta el café?",
      description: "",
      slide: true,
      vocab: [
        ["gustar", "a plăcea", "to like"], ["me gusta", "îmi place", "I like"], ["te gusta", "îți place", "you like"],
        ["le gusta", "îi place", "he / she likes"], ["A Martin le gusta…", "Lui Martin îi place…", "Martin likes…"],
      ],
      rows: [
        [
          group([[img("gustar-me", "Paula, al lado de un café, dice: «Me gusta el café»")], ["## me\nyo → **me** gusta"]]),
          group([[img("gustar-te", "Paula pregunta a Martin: «¿Te gusta el café?»")], ["## te\ntú → **te** gusta"]]),
          group([[img("gustar-le", "Paula habla con Chica; lejos, Martin tiene un café. Paula dice: «A Martin le gusta el café»")], ["## le\nMartin → **le** gusta"]]),
        ],
      ],
    },
    {
      key: "gusta-gustan",
      title: "¿Gusta o gustan?",
      description: "",
      slide: true,
      vocab: [["me gustan", "îmi plac", "I like (more than one thing)"], ["los churros", "churros (gogoși spaniole)", "churros"], ["viajar", "a călători", "to travel"]],
      rows: [
        [
          group([[pic("cosa-queso")], ["### Uno\nMe gust**a** **el** queso."]]),
          group([[pic("comida-churros")], ["### Dos o más\nMe gust**an** **los** churros."]]),
          group([[pic("verbo-viajar")], ["### Verbo\nMe gust**a** viaj**ar**."]]),
        ],
      ],
    },
    {
      key: "mucho-si-no",
      title: "¿Mucho? ¿Sí? ¿No?",
      description: "",
      slide: true,
      vocab: [["Me gusta mucho", "Îmi place mult", "I like it a lot"], ["No me gusta", "Nu îmi place", "I don't like it"]],
      rows: [
        [
          group([[img("gusto-mucho", "Martin, muy contento, piensa en un queso; tres corazones")], ["Me gusta **mucho** el queso."]]),
          group([[img("gusto-si", "Martin sonríe y piensa en un queso; un corazón")], ["Me gusta el queso."]]),
          group([[img("gusto-no", "Paula, triste, piensa en un queso; un corazón con una cruz")], ["**No** me gusta el queso."]]),
        ],
      ],
    },
    {
      key: "cosas",
      title: "¿Qué te gusta?",
      description: "Mira el dibujo y di: «Me gusta…» o «Me gustan…». Después, toca la tarjeta.",
      vocab: [
        ["¿Qué te gusta?", "Ce îți place?", "What do you like?"], ["la paella", "paella", "paella"], ["el helado", "înghețata", "ice cream"],
        ["la música", "muzica", "music"], ["los churros", "churros (gogoși spaniole)", "churros"], ["las naranjas", "portocalele", "oranges"], ["los gatos", "pisicile", "cats"],
      ],
      rows: [
        [flip("comida-paella", "la paella", "Me gusta la paella."), flip("comida-helado", "el helado", "Me gusta el helado."), flip("cosa-cancion", "la música", "Me gusta la música.")],
        [flip("comida-churros", "los churros", "Me gustan los churros."), flip("comida-naranjas", "las naranjas", "Me gustan las naranjas."), flip("cuenta-gatos", "los gatos", "Me gustan los gatos.")],
      ],
    },
    {
      key: "verbos",
      title: "Me gusta viajar",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["viajar", "a călători", "to travel"], ["bailar", "a dansa", "to dance"], ["leer", "a citi", "to read"],
        ["cocinar", "a găti", "to cook"], ["dormir", "a dormi", "to sleep"], ["nadar", "a înota", "to swim"],
      ],
      rows: [VERBS.slice(0, 3), VERBS.slice(3)].map((r) => r.map((v) => flip(`verbo-${v}`, "Me gusta…", v))),
    },
    {
      key: "que-verbo-es",
      title: "¿Qué verbo es?",
      description: "Arrastra cada verbo a su dibujo.",
      rows: [
        ...[["leer", "nadar", "viajar"], ["dormir", "bailar", "cocinar"]].map((r) => r.map((v) => group([[pic(`verbo-${v}`)], [box("Me gusta ___.", { id: `v-${v}` })]]))),
        [group([VERBS.map((v) => word(v))])],
        [drag({ items: VERBS, targets: VERBS.map((v) => [`v-${v}`, v]), explanation: "¡Muy bien! Con un verbo, siempre «me gusta»: me gusta leer, me gusta nadar." })],
      ],
    },
    {
      key: "clasifica",
      title: "Me gusta, me gustan",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [group([["### Me gusta"]], { id: "g-gusta" }), group([["### Me gustan"]], { id: "g-gustan" })],
        [word("la playa"), word("los museos"), word("bailar"), word("las naranjas"), word("el helado")],
        [word("los libros"), word("viajar"), word("los churros"), word("la música"), word("los gatos")],
        [
          classify({
            prompt: "¿Me gusta o me gustan?",
            categories: [["g-gusta", "la playa", "bailar", "el helado", "viajar", "la música"], ["g-gustan", "los museos", "las naranjas", "los libros", "los churros", "los gatos"]],
            explanation: "¡Genial! «El», «la» o un verbo: gusta. «Los» o «las»: gustan.",
          }),
        ],
      ],
    },
    {
      key: "me-te-o-le",
      title: "¿Me, te o le?",
      description: "¿Quién habla? ¿A quién le gusta? Mira el dibujo y elige.",
      vocab: [["¿A quién le gusta?", "Cui îi place?", "Who likes it?"]],
      rows: [...askRows(["me-museos", "te-paella", "le-queso"]), ...askRows(["me-churros", "te-naranjas", "le-gatos"])],
    },
    {
      key: "paula-y-martin",
      title: "Los gustos de Paula y Martin",
      description: "Mira los corazones y elige la frase correcta.",
      vocab: [["los gustos", "gusturile, preferințele", "likes, tastes"]],
      rows: [
        [img("gustos-paula-martin", "Paula: playa sí, churros sí, queso no. Martin: queso sí, museos sí, playa no")],
        ...choice("1. Paula y la playa", ["*A Paula le gusta la playa.", "A Paula no le gusta la playa."], "Hay un corazón: a Paula le gusta la playa."),
        ...choice("2. Martin y la playa", ["A Martin le gusta la playa.", "*A Martin no le gusta la playa."], "El corazón tiene una cruz: a Martin no le gusta la playa."),
        ...choice("3. Martin y los museos", ["A Martin le gusta los museos.", "*A Martin le gustan los museos."], "Los museos son dos o más: «le gustan»."),
        ...choice("4. Paula y el queso", ["*A Paula no le gusta el queso.", "A Paula le no gusta el queso."], "Primero «no» y después «le»: «no le gusta»."),
      ],
    },
    {
      key: "pregunta-y-respuesta",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      rows: [
        [
          group([[word("¿Te gusta el helado?")], [word("¿Te gustan los gatos?")], [word("¿A Martin le gusta el queso?")], [word("¿A Paula le gustan los churros?")], [word("¿Qué te gusta?")]]),
          group([[slate("Sí, le gustan mucho.")], [slate("Me gusta viajar.")], [slate("Sí, me gusta mucho.")], [slate("Sí, le gusta mucho.")], [slate("Sí, me gustan mucho.")]]),
        ],
        [
          match({
            pairs: [
              ["¿Te gusta el helado?", "Sí, me gusta mucho."], ["¿Te gustan los gatos?", "Sí, me gustan mucho."], ["¿A Martin le gusta el queso?", "Sí, le gusta mucho."],
              ["¿A Paula le gustan los churros?", "Sí, le gustan mucho."], ["¿Qué te gusta?", "Me gusta viajar."],
            ],
            explanation: "¡Perfecto! Pregunta con «te» → respuesta con «me».",
          }),
        ],
      ],
    },
    {
      key: "conversacion",
      title: "¿Playa o museos?",
      description: "Martin pregunta y Paula responde. Ordena las frases.",
      vocab: [["¿Y a ti?", "Și ție?", "And you?"]],
      rows: [
        [pic("martin"), pic("paula"), pic("cosa-playa"), pic("cosas-museo")],
        ...[2, 5, 0, 4, 1, 3].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! «¿Te gusta…?» → «Sí, me gusta mucho. ¿Y a ti?»." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Escribe gusta o gustan.",
      rows: [
        ...[
          [["cosa-playa", "Me ___ la playa."], ["cosas-libro", "Me ___ los libros."], ["verbo-cocinar", "¿Te ___ cocinar?"], ["comida-naranjas", "¿Te ___ las naranjas?"]],
          [["cosa-cancion", "A Paula le ___ la música."], ["cosas-museo", "A Martin le ___ los museos."], ["verbo-dormir", "Me ___ mucho dormir."], ["comida-helado", "No me ___ el helado."]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `e-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["e-cosa-playa", "gusta"], ["e-cosas-libro", "gustan"], ["e-verbo-cocinar", "gusta"], ["e-comida-naranjas", "gustan"],
              ["e-cosa-cancion", "gusta"], ["e-cosas-museo", "gustan"], ["e-verbo-dormir", "gusta"], ["e-comida-helado", "gusta"],
            ],
            explanation: "¡Genial! Una cosa o un verbo: gusta. Dos o más cosas: gustan.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Martin habla de las cosas que le gustan.",
      rows: [
        [pic("martin")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Me gusta mucho viajar", "Me gusta los museos", "Yo gusto el café", "No me gusta la playa", "A Paula le gustan los gatos", "A Paula gusta la música"],
            errors: { "Me gusta los museos": "Me gustan los museos", "Yo gusto el café": "Me gusta el café", "A Paula gusta la música": "A Paula le gusta la música" },
            explanation: "Los museos → gustan. Yo → me gusta. A Paula → le gusta.",
          }),
        ],
        ["Me gusta mucho viajar", "Me gusta los museos"].map(slate),
        ["Yo gusto el café", "No me gusta la playa"].map(slate),
        ["A Paula le gustan los gatos", "A Paula gusta la música"].map(slate),
      ],
    },
  ],
};

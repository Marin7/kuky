// A1 · Unidad 7 (Hace buen tiempo) · Lección 2: El presente actual: estar + gerundio — Decir qué estás haciendo ahora.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "gerundio-ahora": "Paula y Martin hablan por teléfono. Paula: «¿Qué estás haciendo?». Martin tiene un libro: «Estoy leyendo»",
  "gerundio-hotel": "Seis ventanas. 1: un chico en la cama. 2: una mujer con un libro. 3: un hombre con un plato. 4: un hombre con una guitarra. 5: una mujer con música. 6: una mujer con una postal",
  "verbo-hablar": "Paula y Martin: «¡Hola!», «¿Qué tal?»", "verbo-comer": "Martin con una paella", "verbo-escribir": "Paula con una postal", "verbo-bailar": "Una mujer con un vestido rojo y notas de música", "verbo-beber": "Una mujer con agua", "verbo-abrir": "Un hombre y una puerta",
  "verbo-leer": "Una mujer con un libro", "verbo-dormir": "Un chico en la cama, por la noche", "verbo-cocinar": "Un hombre con un gorro blanco en la cocina", "verbo-nadar": "Un hombre en el agua del mar",
  "ocio-musica": "Una mujer con auriculares; al lado, notas", "ocio-guitarra": "Martin con un instrumento de madera", "ocio-pasear": "Paula en el parque con un perro", "ocio-futbol": "Un chico con una pelota delante de una portería", "ocio-cartas": "Dos personas en una mesa con corazones, picas y tréboles en la mano",
  "ocio-peliculas": "Paula y Chica en el sofá, delante de una pantalla",
  "rutina-ducharse-martin": "Martin en el baño, con agua y jabón", "reflexivo-peinarse": "Paula delante del espejo, con un peine rojo", "juntos-dientes": "Paula y Martin delante del espejo, con un cepillo en la boca",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos",
  "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-vosotros-q": "Paula habla con Martin y una amiga. La luz está en los dos", "persona-ellas-q": "Martin habla con Chica. La luz está en Paula y una amiga, lejos",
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
  lesson: "bb9b65cb-324c-4196-a6b2-5b10bf355c76",
  pages: [
    {
      key: "que-estas-haciendo",
      title: "¿Qué estás haciendo?",
      description: "",
      slide: true,
      vocab: [["¿Qué estás haciendo?", "Ce faci acum?", "What are you doing?"], ["Estoy leyendo", "Citesc (acum)", "I am reading"], ["ahora", "acum", "now"], ["ahora mismo", "chiar acum", "right now"]],
      rows: [[pic("gerundio-ahora"), "### Ahora\nMartin **está leyendo**.\nPaula **está hablando** por teléfono.\n### ¿Cómo es?\n**estar** + leyendo, hablando…"]],
    },
    {
      key: "la-forma",
      title: "-ando, -iendo",
      description: "",
      slide: true,
      vocab: [["estoy", "sunt (eu)", "I am"], ["estás", "ești", "you are"], ["está", "este", "he / she is"], ["estamos", "suntem", "we are"], ["estáis", "sunteți", "you (all) are"], ["están", "sunt (ei / ele)", "they are"], ["el gerundio", "gerunziul", "the gerund"]],
      rows: [
        [
          group([["### Estar\nyo **estoy**\ntú **estás**\nél, ella **está**\nnosotros **estamos**\nvosotros **estáis**\nellos, ellas **están**"]]),
          group([["### -ar → -ando\nhablar → habl**ando**\nbailar → bail**ando**"], ["### -er, -ir → -iendo\ncomer → com**iendo**\nescribir → escrib**iendo**"]]),
        ],
      ],
    },
    {
      key: "tarjetas",
      title: "¿Cómo es el gerundio?",
      description: "Mira el verbo y di el gerundio. Después, toca la tarjeta.",
      rows: [
        [flip("verbo-hablar", "hablar", "Están hablando."), flip("verbo-bailar", "bailar", "Está bailando."), flip("verbo-cocinar", "cocinar", "Está cocinando.")],
        [flip("verbo-comer", "comer", "Está comiendo."), flip("verbo-beber", "beber", "Está bebiendo."), flip("verbo-abrir", "abrir", "Está abriendo la puerta.")],
      ],
      vocab: [["hablando", "vorbind", "speaking"], ["bailando", "dansând", "dancing"], ["cocinando", "gătind", "cooking"], ["comiendo", "mâncând", "eating"], ["bebiendo", "bând", "drinking"], ["abriendo", "deschizând", "opening"]],
    },
    {
      key: "ando-o-iendo",
      title: "¿-ando o -iendo?",
      description: "Arrastra cada verbo a su grupo.",
      rows: [
        [group([["### -ando"]], { id: "g-ando" }), group([["### -iendo"]], { id: "g-iendo" })],
        ["viajar", "escribir", "nadar", "beber", "trabajar"].map((w) => word(w)),
        ["vivir", "cocinar", "hacer", "jugar", "salir"].map((w) => word(w)),
        [classify({
          categories: [["g-ando", "viajar", "nadar", "trabajar", "cocinar", "jugar"], ["g-iendo", "escribir", "beber", "vivir", "hacer", "salir"]],
          explanation: "Los verbos en -ar: viajando, nadando… Los verbos en -er y en -ir: bebiendo, saliendo…",
        })],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "Dos verbos son diferentes. Toca la tarjeta.",
      vocab: [["leyendo", "citind", "reading"], ["durmiendo", "dormind", "sleeping"]],
      rows: [
        [flip("verbo-leer", "leer", "Está leyendo. (i → y)"), flip("verbo-dormir", "dormir", "Está durmiendo. (o → u)")],
        [group([["### ¿leyendo o leiendo?"], [word("leyendo", { id: "a-0" }), word("leiendo", { id: "a-1" })]]), group([["### ¿dormiendo o durmiendo?"], [word("dormiendo", { id: "b-1" }), word("durmiendo", { id: "b-0" })]])],
        [question({ answers: ["a-0", "a-1"], correct: "a-0", explanation: "Leer → leyendo, con «y» (i griega)." }), question({ answers: ["b-1", "b-0"], correct: "b-0", explanation: "Dormir → durmiendo, con «u»." })],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la frase",
      description: "Haz clic en un dibujo y después en su frase.",
      rows: [
        ["ocio-musica", "verbo-nadar", "ocio-guitarra"].map(pic),
        ["ocio-futbol", "ocio-cartas", "ocio-pasear"].map(pic),
        ["Están jugando a las cartas.", "Está tocando la guitarra."].map((w) => word(w)),
        ["Está paseando.", "Está escuchando música."].map((w) => word(w)),
        ["Está nadando.", "Está jugando al fútbol."].map((w) => word(w)),
        [match({
          pairs: [["ocio-musica", "Está escuchando música."], ["verbo-nadar", "Está nadando."], ["ocio-guitarra", "Está tocando la guitarra."], ["ocio-futbol", "Está jugando al fútbol."], ["ocio-cartas", "Están jugando a las cartas."], ["ocio-pasear", "Está paseando."]],
          explanation: "¡Muy bien! Una persona: está. Dos personas: están.",
        })],
      ],
    },
    {
      key: "el-verbo-estar",
      title: "¿Estoy, estás, está…?",
      description: "Mira la luz amarilla y arrastra el verbo.",
      rows: [
        ...[[["yo", "Yo ___ comiendo."], ["tu", "Tú ___ leyendo."], ["el", "Él ___ cocinando."]], [["nosotros", "Nosotros ___ bailando."], ["vosotros", "Vosotros ___ jugando."], ["ellas", "Ellas ___ paseando."]]]
          .map((row) => row.map(([p, t]) => group([[pic(`persona-${p}-q`)], [box(t, { id: `v-${p}` })]]))),
        [group([["estáis", "estoy", "están"].map((w) => word(w)), ["está", "estamos", "estás"].map((w) => word(w))])],
        [drag({
          items: ["estáis", "estoy", "están", "está", "estamos", "estás"],
          targets: [["v-yo", "estoy"], ["v-tu", "estás"], ["v-el", "está"], ["v-nosotros", "estamos"], ["v-vosotros", "estáis"], ["v-ellas", "están"]],
          explanation: "¡Genial! El verbo «estar» cambia; el gerundio es siempre igual.",
        })],
      ],
    },
    {
      key: "el-hotel",
      title: "El Hotel Sol",
      description: "Mira las ventanas y escribe el número.",
      rows: [
        [pic("gerundio-hotel")],
        [box("Está leyendo: ventana ___"), box("Está bailando: ventana ___"), box("Está durmiendo: ventana ___")],
        [box("Está comiendo: ventana ___"), box("Está escribiendo: ventana ___"), box("Está tocando la guitarra: ventana ___")],
        [blanks({
          blanks: [["Está leyendo: ventana ___", "2", "dos"], ["Está bailando: ventana ___", "5", "cinco"], ["Está durmiendo: ventana ___", "1", "uno"], ["Está comiendo: ventana ___", "3", "tres"], ["Está escribiendo: ventana ___", "6", "seis"], ["Está tocando la guitarra: ventana ___", "4", "cuatro"]],
          explanation: "¡Perfecto! El chico de la ventana 1 está durmiendo… ¡con la música de la ventana 4!",
        })],
      ],
      vocab: [["la ventana", "fereastra", "the window"]],
    },
    {
      key: "me-estoy-duchando",
      title: "Me estoy duchando",
      description: "Mira el dibujo y elige.",
      vocab: [["Me estoy duchando", "Fac duș (acum)", "I am having a shower"], ["Se está peinando", "Se piaptănă (acum)", "She is combing her hair"]],
      rows: [
        ["Me, te, se, nos… van **antes** de «estar»: **me** estoy duchando."],
        ...askRow([
          ["r1", [[pic("rutina-ducharse-martin")]], ["Se está duchando.", "Está se duchando.", "Me está duchando."], [1, 0, 2], "Martin (él): se está duchando."],
          ["r2", [[pic("reflexivo-peinarse")]], ["Se está peinando.", "Se está peinado.", "Te está peinando."], [2, 1, 0], "Peinar → peinando. Paula se está peinando."],
          ["r3", [[pic("juntos-dientes")]], ["Se están lavando los dientes.", "Se está lavando los dientes.", "Nos están lavando los dientes."], [1, 2, 0], "Paula y Martin son dos: se están lavando los dientes."],
        ]),
      ],
    },
    {
      key: "ahora-o-siempre",
      title: "¿Ahora o todos los días?",
      description: "Arrastra cada frase a su grupo.",
      vocab: [["todos los días", "în fiecare zi", "every day"], ["en este momento", "în acest moment", "at this moment"]],
      rows: [
        [group([["### Ahora\nestoy + -ando, -iendo"]], { id: "g-ahora" }), group([["### Todos los días\npresente"]], { id: "g-siempre" })],
        ["Paula está comiendo paella.", "Martin trabaja en casa."].map(slate),
        ["Me levanto a las siete.", "Estamos viendo una película."].map(slate),
        ["¿Qué estás haciendo?", "Los domingos paseo."].map(slate),
        [classify({
          categories: [["g-ahora", "Paula está comiendo paella.", "Estamos viendo una película.", "¿Qué estás haciendo?"], ["g-siempre", "Martin trabaja en casa.", "Me levanto a las siete.", "Los domingos paseo."]],
          explanation: "En este momento: estoy comiendo. Todos los días: como.",
        })],
      ],
    },
    {
      key: "por-telefono",
      title: "Por teléfono",
      description: "Ordena la conversación.",
      rows: [
        [pic("ocio-peliculas")],
        ["— Con Chica. ¡Le gustan las películas!"].map(slate),
        ["— ¡Hola, Paula! ¿Qué estás haciendo?"].map(slate),
        ["— ¿Con quién?"].map(slate),
        ["— Hola. Estoy viendo una película."].map(slate),
        ["— Yo estoy cocinando. ¡Hasta luego!"].map(slate),
        ["— ¡Ja, ja! ¿Y tú? ¿Qué estás haciendo?"].map(slate),
        [sort({
          items: ["— ¡Hola, Paula! ¿Qué estás haciendo?", "— Hola. Estoy viendo una película.", "— ¿Con quién?", "— Con Chica. ¡Le gustan las películas!", "— ¡Ja, ja! ¿Y tú? ¿Qué estás haciendo?", "— Yo estoy cocinando. ¡Hasta luego!"],
          explanation: "¡Muy bien! Paula está en el sofá con Chica y Martin está en la cocina.",
        })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe el gerundio",
      description: "Mira el dibujo y escribe el verbo.",
      rows: [
        [["verbo-hablar", "Están ___ (hablar)."], ["verbo-comer", "Está ___ (comer)."], ["verbo-escribir", "Está ___ (escribir)."]].map(([x, t]) => group([[pic(x)], [box(t)]])),
        [["verbo-cocinar", "Está ___ (cocinar)."], ["verbo-leer", "Está ___ (leer)."], ["verbo-dormir", "Está ___ (dormir)."]].map(([x, t]) => group([[pic(x)], [box(t)]])),
        [blanks({
          blanks: [["Están ___ (hablar).", "hablando"], ["Está ___ (comer).", "comiendo"], ["Está ___ (escribir).", "escribiendo"], ["Está ___ (cocinar).", "cocinando"], ["Está ___ (leer).", "leyendo"], ["Está ___ (dormir).", "durmiendo"]],
          explanation: "¡Genial! ¿Y tú? ¿Qué estás haciendo? ¡Estás aprendiendo español!",
        })],
      ],
      vocab: [["aprender", "a învăța", "to learn"]],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Estoy leyendo un libro", "Paula es comiendo", "Están bailando", "Martin está escribando", "Nos estamos duchando", "¿Qué estás hacer?"],
          errors: { "Paula es comiendo": "Paula está comiendo", "Martin está escribando": "Martin está escribiendo", "¿Qué estás hacer?": "¿Qué estás haciendo?" },
          explanation: "Siempre con «estar»: está comiendo, está escribiendo, ¿qué estás haciendo?",
        })],
        ["Estoy leyendo un libro", "Paula es comiendo"].map(slate),
        ["Están bailando", "Martin está escribando"].map(slate),
        ["Nos estamos duchando", "¿Qué estás hacer?"].map(slate),
      ],
    },
  ],
};

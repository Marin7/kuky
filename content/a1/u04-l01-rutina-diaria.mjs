// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 1: Rutina diaria — Me levanto, desayuno, voy al trabajo: un día normal.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its verb (it is the answer).
const DOES = {
  despertarse: "en la cama; al lado, un reloj: son las siete", levantarse: "al lado de la cama, con los brazos arriba; por la ventana sale el sol",
  ducharse: "en el baño, con agua y jabón", vestirse: "con una chaqueta roja delante del armario", desayunar: "con café, pan y zumo; por la ventana sale el sol",
  dientes: "delante del espejo, con un cepillo en la boca", ir: "en la calle por la mañana; una flecha hacia la oficina", volver: "en la calle por la tarde; una flecha hacia la casa",
  comer: "con una paella; son las dos de la tarde", cenar: "con una ensalada; son las nueve de la noche", acostarse: "por la noche; una flecha hacia la cama",
};
const ALT = {
  ...Object.fromEntries(Object.entries(DOES).flatMap(([k, d]) => [[`rutina-${k}`, `Paula ${d}`], [`rutina-${k}-martin`, `Martin ${d}`]])),
  "rutina-trabajar-martin": "Martin en una mesa, con un ordenador", "pregunta-dedicas": "Paula, la profesora, delante de una pizarra",
  "rutina-martin": "El día de Martin. 7:00, al lado de la cama; 7:15, en la ducha; 8:00, con café y pan; 9:00, con el ordenador; 21:00, con una ensalada; 23:30, hacia la cama",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin",
  "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "casa-salon": "Un sofá, una televisión y una lámpara", "cosa-playa": "Mar, arena y sol",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: name, alt: ALT[name], label: "Yo…" }, back, { color: "blue" });
const who = (key, pronoun) => img(`persona-${key}`, `${ALT[`persona-${key}-q`]}: «${pronoun}»`);

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "3c7ae5ef-c466-41ac-8d00-9c6c97233af8",
  pages: [
    {
      key: "mi-rutina",
      title: "Mi rutina",
      description: "",
      slide: true,
      vocab: [
        ["la rutina diaria", "rutina zilnică", "the daily routine"], ["me levanto", "mă dau jos din pat", "I get up"], ["trabajo", "lucrez", "I work"],
        ["me acuesto", "mă culc", "I go to bed"], ["por la noche", "seara, noaptea", "in the evening, at night"],
      ],
      rows: [
        [
          group([[pic("rutina-levantarse")], ["### Por la mañana\n**Me levanto** a las siete."]]),
          group([[pic("pregunta-dedicas")], ["### Por la tarde\n**Trabajo**."]]),
          group([[pic("rutina-acostarse")], ["### Por la noche\n**Me acuesto** a las once."]]),
        ],
      ],
    },
    {
      key: "por-la-manana",
      title: "Por la mañana",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["despertarse", "a se trezi", "to wake up"], ["levantarse", "a se da jos din pat", "to get up"], ["ducharse", "a face duș", "to have a shower"],
        ["vestirse", "a se îmbrăca", "to get dressed"], ["desayunar", "a lua micul dejun", "to have breakfast"], ["lavarse los dientes", "a se spăla pe dinți", "to brush your teeth"],
      ],
      rows: [
        [flip("rutina-despertarse", "me despierto"), flip("rutina-levantarse", "me levanto"), flip("rutina-ducharse", "me ducho")],
        [flip("rutina-vestirse", "me visto"), flip("rutina-desayunar", "desayuno"), flip("rutina-dientes", "me lavo los dientes")],
      ],
    },
    {
      key: "la-tarde-y-la-noche",
      title: "El trabajo, la tarde y la noche",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["ir al trabajo", "a merge la serviciu", "to go to work"], ["trabajar", "a lucra", "to work"], ["comer", "a mânca, a lua prânzul", "to eat, to have lunch"],
        ["volver a casa", "a se întoarce acasă", "to go back home"], ["cenar", "a lua cina", "to have dinner"], ["acostarse", "a se culca", "to go to bed"],
      ],
      rows: [
        [flip("rutina-ir", "voy al trabajo"), flip("pregunta-dedicas", "trabajo"), flip("rutina-comer", "como")],
        [flip("rutina-volver", "vuelvo a casa"), flip("rutina-cenar", "ceno"), flip("rutina-acostarse", "me acuesto")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la frase",
      description: "Haz clic en un dibujo y después en su frase.",
      rows: [
        ["rutina-ducharse", "rutina-cenar", "rutina-ir", "rutina-vestirse"].map(pic),
        ["rutina-dientes", "rutina-despertarse", "rutina-volver", "rutina-desayunar"].map(pic),
        ["me visto", "vuelvo a casa", "me ducho", "desayuno"].map((w) => word(w)),
        ["ceno", "me lavo los dientes", "voy al trabajo", "me despierto"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["rutina-ducharse", "me ducho"], ["rutina-cenar", "ceno"], ["rutina-ir", "voy al trabajo"], ["rutina-vestirse", "me visto"],
              ["rutina-dientes", "me lavo los dientes"], ["rutina-despertarse", "me despierto"], ["rutina-volver", "vuelvo a casa"], ["rutina-desayunar", "desayuno"],
            ],
            explanation: "¡Muy bien! Es el día de Paula, de la mañana a la noche.",
          }),
        ],
      ],
    },
    {
      key: "me-te-se",
      title: "Me, te, se",
      description: "",
      slide: true,
      vocab: [["me levanto", "mă dau jos din pat", "I get up"], ["te levantas", "te dai jos din pat", "you get up"], ["se levanta", "se dă jos din pat", "he / she gets up"]],
      rows: [
        [
          group([[who("yo", "yo")], ["### yo\n**me** levanto\n**me** ducho"]]),
          group([[who("tu", "tú")], ["### tú\n**te** levantas\n**te** duchas"]]),
          group([[who("ella", "ella")], ["### él, ella\n**se** levanta\n**se** ducha"]]),
        ],
      ],
    },
    {
      key: "con-me-o-sin-me",
      title: "¿Con «me» o sin «me»?",
      description: "Arrastra cada verbo a su grupo.",
      vocab: [["con", "cu", "with"], ["sin", "fără", "without"]],
      rows: [
        [group([["### con «me»\nyo **me** …"]], { id: "g-con" }), group([["### sin «me»\nyo …"]], { id: "g-sin" })],
        ["desayuno", "levanto", "voy al trabajo", "ducho", "ceno"].map((w) => word(w)),
        ["visto", "trabajo", "acuesto", "vuelvo a casa", "despierto"].map((w) => word(w)),
        [
          classify({
            categories: [["g-con", "levanto", "ducho", "visto", "acuesto", "despierto"], ["g-sin", "desayuno", "voy al trabajo", "ceno", "trabajo", "vuelvo a casa"]],
            explanation: "¡Genial! Me levanto y me ducho, pero desayuno y ceno.",
          }),
        ],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "Estos verbos son diferentes.",
      vocab: [
        ["me despierto", "mă trezesc", "I wake up"], ["me acuesto", "mă culc", "I go to bed"], ["me visto", "mă îmbrac", "I get dressed"],
        ["voy / vas / va", "merg / mergi / merge", "I go / you go / he, she goes"], ["vuelvo / vuelves / vuelve", "mă întorc / te întorci / se întoarce", "I go back / you go back / he, she goes back"],
      ],
      rows: [
        [
          group([[pic("rutina-despertarse")], ["### despertarse\nyo me desp**ie**rto\ntú te desp**ie**rtas\nella se desp**ie**rta"]]),
          group([[pic("rutina-acostarse")], ["### acostarse\nyo me ac**ue**sto\ntú te ac**ue**stas\nella se ac**ue**sta"]]),
        ],
        [
          group([[pic("rutina-vestirse")], ["### vestirse\nyo me v**i**sto\ntú te v**i**stes\nella se v**i**ste"]]),
          group([[pic("rutina-ir")], ["### ir\nyo **voy**\ntú **vas**\nella **va**"]]),
        ],
      ],
    },
    {
      key: "la-palabra-que-falta",
      title: "¿Yo, tú, él o ella?",
      description: "Mira la luz amarilla y arrastra las palabras que faltan.",
      rows: [
        ...[
          [["yo", "l", "Yo ___ a las siete."], ["tu", "l", "Tú ___ a las ocho."], ["ella", "l", "Ella ___ a las nueve."]],
          [["yo", "a", "Yo ___ a las diez."], ["tu", "a", "Tú ___ a las once."], ["el", "a", "Él ___ a las doce."]],
        ].map((row) => row.map(([p, v, text]) => group([[pic(`persona-${p}-q`)], [box(text, { id: `${v}-${p}` })]]))),
        [group([["se levanta", "me acuesto", "te levantas"].map((w) => word(w)), ["te acuestas", "me levanto", "se acuesta"].map((w) => word(w))])],
        [
          drag({
            prompt: "Arriba: levantarse. Abajo: acostarse.",
            items: ["se levanta", "me acuesto", "te levantas", "te acuestas", "me levanto", "se acuesta"],
            targets: [["l-yo", "me levanto"], ["l-tu", "te levantas"], ["l-ella", "se levanta"], ["a-yo", "me acuesto"], ["a-tu", "te acuestas"], ["a-el", "se acuesta"]],
            explanation: "¡Muy bien! Yo me…, tú te…, él y ella se…",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "Mira a Martin y elige la palabra.",
      rows: [
        ...askRow([
          ["q1", [[pic("rutina-ducharse-martin")], ["Martin ___."]], ["se ducha", "me ducho", "se acuesta"], [1, 0, 2], "Martin está en la ducha: se ducha."],
          ["q2", [[pic("rutina-desayunar-martin")], ["Martin ___."]], ["desayuna", "cena", "desayuno"], [1, 2, 0], "Es por la mañana: desayuna."],
          ["q3", [[pic("rutina-vestirse-martin")], ["Martin ___."]], ["se viste", "te vistes", "se lava"], [0, 2, 1], "Con Martin, «se»: se viste."],
        ]),
        ...askRow([
          ["q4", [[pic("rutina-ir-martin")], ["Martin ___ al trabajo."]], ["va", "voy", "vuelve"], [2, 1, 0], "Yo voy, tú vas, Martin va."],
          ["q5", [[pic("rutina-volver-martin")], ["Martin ___ a casa."]], ["vuelve", "vuelvo", "cena"], [1, 0, 2], "Es por la tarde: Martin vuelve a casa."],
          ["q6", [[pic("rutina-dientes-martin")], ["Martin ___ los dientes."]], ["se lava", "me lavo", "se viste"], [2, 1, 0], "Martin se lava los dientes en el baño."],
        ]),
      ],
    },
    {
      key: "el-dia-de-martin",
      title: "El día de Martin",
      description: "Mira las horas y elige.",
      rows: [
        [pic("rutina-martin")],
        ...askRow([
          ["m1", [["### ¿A qué hora se levanta?"]], ["a las siete", "a las ocho", "a las nueve"], [1, 0, 2], "7:00: Martin se levanta a las siete."],
          ["m2", [["### ¿A qué hora se ducha?"]], ["a las siete y cuarto", "a las siete y media", "a las ocho"], [2, 1, 0], "7:15: se ducha a las siete y cuarto."],
        ]),
        ...askRow([
          ["m3", [["### ¿A qué hora cena?"]], ["a las nueve de la noche", "a las nueve de la mañana", "a las once de la noche"], [1, 2, 0], "21:00: cena a las nueve de la noche. A las nueve de la mañana, trabaja."],
          ["m4", [["### ¿A qué hora se acuesta?"]], ["a las once y media", "a las once", "a las doce y media"], [1, 0, 2], "23:30: se acuesta a las once y media."],
        ]),
      ],
    },
    {
      key: "el-dia-de-paula",
      title: "El día de Paula",
      description: "Lee y ordena los dibujos.",
      vocab: [["primero", "mai întâi", "first"], ["después", "după aceea, apoi", "then, afterwards"]],
      rows: [
        [group([["**Primero**, me despierto, me levanto y desayuno.\n**Después**, voy al trabajo. A las dos, como.\nPor la tarde, vuelvo a casa.\nPor la noche, ceno y me acuesto."]])],
        ["rutina-comer", "rutina-levantarse", "rutina-acostarse", "rutina-ir"].map(pic),
        ["rutina-desayunar", "rutina-cenar", "rutina-despertarse", "rutina-volver"].map(pic),
        [
          sort({
            items: ["despertarse", "levantarse", "desayunar", "ir", "comer", "volver", "cenar", "acostarse"].map((k) => `rutina-${k}`),
            explanation: "¡Perfecto! Primero me despierto; después me levanto y desayuno.",
          }),
        ],
      ],
    },
    {
      key: "pregunta-y-respuesta",
      title: "Pregunta y respuesta",
      description: "Haz clic en una pregunta y después en su respuesta.",
      rows: [
        ...[
          ["¿A qué hora te levantas?", "No, por la noche."],
          ["¿Te duchas por la mañana?", "Voy en tren."],
          ["¿Qué desayunas?", "Me levanto a las siete."],
          ["¿Cómo vas al trabajo?", "A las once de la noche."],
          ["¿A qué hora te acuestas?", "Café y churros."],
        ].map(([a, b]) => [slate(a), word(b, { size: "LARGE" })]),
        [
          match({
            pairs: [
              ["¿A qué hora te levantas?", "Me levanto a las siete."], ["¿Te duchas por la mañana?", "No, por la noche."], ["¿Qué desayunas?", "Café y churros."],
              ["¿Cómo vas al trabajo?", "Voy en tren."], ["¿A qué hora te acuestas?", "A las once de la noche."],
            ],
            explanation: "¡Muy bien! ¿Te levantas? → Me levanto. ¿Vas? → Voy. ¿Y tú? ¿A qué hora te levantas?",
          }),
        ],
      ],
    },
    {
      key: "de-viaje",
      title: "¿En casa o de viaje?",
      description: "Lee y arrastra cada frase a su grupo.",
      vocab: [["de viaje", "în călătorie", "on a trip"], ["normalmente", "de obicei", "usually"]],
      rows: [
        [group([["**Paula:** Normalmente me levanto a las siete. ¡De viaje, me levanto a las diez!"]])],
        [group([["### En casa"], [pic("casa-salon")]], { id: "g-casa" }), group([["### De viaje"], [pic("cosa-playa")]], { id: "g-viaje" })],
        ["desayuno en el hotel", "voy al trabajo", "me levanto a las diez"].map((w) => word(w)),
        ["me levanto a las siete", "como en la playa", "ceno en mi cocina"].map((w) => word(w)),
        [
          classify({
            categories: [["g-casa", "voy al trabajo", "me levanto a las siete", "ceno en mi cocina"], ["g-viaje", "desayuno en el hotel", "me levanto a las diez", "como en la playa"]],
            explanation: "¡Genial! De viaje, la rutina es diferente: hotel, playa y ¡me levanto a las diez!",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe lo que falta.",
      rows: [
        ...[
          [["rutina-levantarse", "Yo ___ a las siete. (levantarse)"], ["rutina-ducharse-martin", "Martin ___. (ducharse)"], ["rutina-desayunar", "Yo ___ café y pan. (desayunar)"], ["rutina-vestirse", "Yo ___. (vestirse)"]],
          [["rutina-ir-martin", "Martin ___ al trabajo. (ir)"], ["rutina-volver", "Yo ___ a casa. (volver)"], ["rutina-cenar-martin", "¿Tú ___ a las nueve? (cenar)"], ["rutina-acostarse", "Paula ___ a las once. (acostarse)"]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-rutina-levantarse", "me levanto"], ["w-rutina-ducharse-martin", "se ducha"], ["w-rutina-desayunar", "desayuno"], ["w-rutina-vestirse", "me visto"],
              ["w-rutina-ir-martin", "va"], ["w-rutina-volver", "vuelvo"], ["w-rutina-cenar-martin", "cenas"], ["w-rutina-acostarse", "se acuesta"],
            ],
            explanation: "¡Perfecto! Primero mira quién es: yo me…, tú te…, Paula se…",
          }),
        ],
      ],
      vocab: [["el pan", "pâinea", "the bread"]],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira quién es y mira «me», «te», «se».",
      rows: [
        [pic("rutina-ducharse"), pic("rutina-vestirse-martin"), pic("rutina-desayunar")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Yo me levanto a las siete", "Tú se duchas por la mañana", "Paula se acuesta a las once", "Martin me viste", "Yo me desayuno a las ocho", "Ella va al trabajo"],
            errors: { "Tú se duchas por la mañana": "Tú te duchas por la mañana", "Martin me viste": "Martin se viste", "Yo me desayuno a las ocho": "Yo desayuno a las ocho" },
            explanation: "Tú te duchas, Martin se viste y yo desayuno, sin «me».",
          }),
        ],
        ["Yo me levanto a las siete", "Tú se duchas por la mañana"].map(slate),
        ["Paula se acuesta a las once", "Martin me viste"].map(slate),
        ["Yo me desayuno a las ocho", "Ella va al trabajo"].map(slate),
      ],
    },
  ],
};

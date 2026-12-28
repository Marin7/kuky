// A1 · Unidad 5 (De compras juntos) · Lección 2: Los verbos reflexivos — Me lavo, te peinas, nos sentamos: ¿lavar o lavarse?
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its verb (it is the answer).
const ALT = {
  "reflexivo-lavarse": "Martin delante del espejo, con agua y jabón en la cara", "reflexivo-afeitarse": "Martin delante del espejo, con espuma blanca en la barba",
  "reflexivo-peinarse": "Paula delante del espejo, con un peine rojo", "reflexivo-maquillarse": "Paula delante del espejo, con un pintalabios",
  "reflexivo-mirarse": "Paula con un espejo en la mano: en el espejo está Paula", "reflexivo-banarse": "Un chico en el agua, con jabón y un pato amarillo",
  "reflexivo-sentarse": "Paula y una flecha hacia la silla",
  "noreflexivo-lavar-coche": "Martin con un coche rojo, agua y jabón", "noreflexivo-peinar-gata": "Paula con un peine rojo y Chica", "noreflexivo-mirar-mapa": "Paula con un mapa",
  "juntos-dientes": "Paula y Martin delante del espejo, con un cepillo en la boca", "juntos-peinarse": "Paula y una amiga delante del espejo, con dos peines",
  "juntos-sentarse": "Paula y Martin en un banco del jardín",
  "rutina-despertarse": "Paula en la cama; al lado, un reloj: son las siete", "rutina-acostarse": "Paula por la noche; una flecha hacia la cama",
  "rutina-vestirse": "Paula con una chaqueta roja delante del armario", "rutina-vestirse-martin": "Martin con una chaqueta roja delante del armario",
  "rutina-ducharse": "Paula en el baño, con agua y jabón", "rutina-levantarse": "Paula al lado de la cama, con los brazos arriba; por la ventana sale el sol",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-vosotros-q": "Paula habla con Martin y una amiga. La luz está en los dos",
  "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
  "cosa-hotel": "Un edificio con muchas ventanas",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: name, alt: ALT[name], label: "¿Qué verbo es?" }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const TALK = [
  "— ¡Hola! ¿A qué hora os levantáis mañana?", "— Nos levantamos a las siete.", "— ¡A las siete! ¿Y desayunáis en el hotel?",
  "— No, desayunamos en el tren.", "— Muy bien. ¡Buen viaje!",
];

export default {
  lesson: "3c789a86-28f8-49cc-8d63-2cb1d83b9d26",
  pages: [
    {
      key: "lavar-o-lavarse",
      title: "¿Lavar o lavarse?",
      description: "",
      slide: true,
      vocab: [
        ["el verbo reflexivo", "verbul reflexiv", "the reflexive verb"], ["lavar", "a spăla", "to wash (something)"], ["lavarse", "a se spăla", "to wash (yourself)"],
        ["el coche", "mașina", "the car"],
      ],
      rows: [
        [
          group([[pic("noreflexivo-lavar-coche")], ["### lavar\nMartin **lava** el coche."]]),
          group([[pic("reflexivo-lavarse")], ["### lavar**se**\nMartin **se lava**."]]),
        ],
      ],
    },
    {
      key: "verbos-nuevos",
      title: "Verbos nuevos",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["peinarse", "a se pieptăna", "to comb your hair"], ["afeitarse", "a se bărbieri", "to shave"], ["maquillarse", "a se machia", "to put on make-up"],
        ["bañarse", "a face baie", "to have a bath"], ["mirarse", "a se privi", "to look at yourself"], ["sentarse", "a se așeza", "to sit down"],
      ],
      rows: [
        [flip("reflexivo-peinarse", "peinarse"), flip("reflexivo-afeitarse", "afeitarse"), flip("reflexivo-maquillarse", "maquillarse")],
        [flip("reflexivo-banarse", "bañarse"), flip("reflexivo-mirarse", "mirarse"), flip("reflexivo-sentarse", "sentarse")],
      ],
    },
    {
      key: "con-se-o-sin-se",
      title: "¿Con «se» o sin «se»?",
      description: "Mira el dibujo y elige.",
      vocab: [["con", "cu", "with"], ["sin", "fără", "without"], ["peinar", "a pieptăna", "to comb (someone)"], ["mirar", "a privi", "to look at"], ["el mapa", "harta", "the map"]],
      rows: [
        ...askRow([
          ["a1", [[pic("reflexivo-peinarse")]], ["Paula se peina.", "Paula peina a Chica."], [1, 0], "Paula peina a Paula: Paula se peina."],
          ["a2", [[pic("noreflexivo-peinar-gata")]], ["Paula peina a Chica.", "Paula se peina."], [1, 0], "Paula peina a Chica: sin «se»."],
        ]),
        ...askRow([
          ["b1", [[pic("noreflexivo-mirar-mapa")]], ["Paula mira el mapa.", "Paula se mira."], [0, 1], "Paula mira una cosa, el mapa: sin «se»."],
          ["b2", [[pic("reflexivo-mirarse")]], ["Paula se mira.", "Paula mira el mapa."], [1, 0], "En el espejo está Paula: Paula se mira."],
        ]),
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y el verbo",
      description: "Haz clic en un dibujo y después en su verbo.",
      rows: [
        ["reflexivo-sentarse", "reflexivo-afeitarse", "rutina-ducharse", "reflexivo-peinarse"].map(pic),
        ["reflexivo-banarse", "rutina-vestirse", "reflexivo-maquillarse", "rutina-levantarse"].map(pic),
        ["peinarse", "levantarse", "sentarse", "bañarse"].map((w) => word(w)),
        ["vestirse", "afeitarse", "maquillarse", "ducharse"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["reflexivo-sentarse", "sentarse"], ["reflexivo-afeitarse", "afeitarse"], ["rutina-ducharse", "ducharse"], ["reflexivo-peinarse", "peinarse"],
              ["reflexivo-banarse", "bañarse"], ["rutina-vestirse", "vestirse"], ["reflexivo-maquillarse", "maquillarse"], ["rutina-levantarse", "levantarse"],
            ],
            explanation: "¡Muy bien! Todos los verbos tienen «se» al final: son reflexivos.",
          }),
        ],
      ],
    },
    {
      key: "me-te-se-nos-os-se",
      title: "Me, te, se, nos, os, se",
      description: "",
      slide: true,
      vocab: [["Nos lavamos los dientes", "Ne spălăm pe dinți", "We brush our teeth"], ["nos lavamos", "ne spălăm", "we wash"], ["os laváis", "vă spălați", "you wash (plural)"], ["se lavan", "se spală", "they wash"]],
      rows: [
        [
          group([[pic("juntos-dientes")], ["— **Nos lavamos** los dientes."]]),
          group([["## lavarse"], ["yo **me** lavo\ntú **te** lavas\nél, ella **se** lava", "nosotros **nos** lavamos\nvosotros **os** laváis\nellos, ellas **se** lavan"]]),
        ],
      ],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "Mira la luz amarilla y arrastra la palabra a su lugar.",
      rows: [
        [["yo", "Yo ___ peino."], ["tu", "Tú ___ peinas."], ["ella", "Ella ___ peina."]].map(([p, t]) => group([[pic(`persona-${p}-q`)], [box(t, { id: `p-${p}` })]])),
        [["nosotros", "Nosotros ___ peinamos."], ["vosotros", "Vosotros ___ peináis."], ["ellos", "Ellos ___ peinan."]].map(([p, t]) => group([[pic(`persona-${p}-q`)], [box(t, { id: `p-${p}` })]])),
        [group([[word("os"), word("se", { id: "se-1" }), word("me"), word("nos"), word("se", { id: "se-2" }), word("te")]])],
        [
          drag({
            items: ["os", "se-1", "me", "nos", "se-2", "te"],
            targets: [["p-yo", "me"], ["p-tu", "te"], ["p-ella", "se-1", "se-2"], ["p-nosotros", "nos"], ["p-vosotros", "os"], ["p-ellos", "se-1", "se-2"]],
            explanation: "¡Perfecto! Me, te, se, nos, os, se. Con ella y con ellos, «se».",
          }),
        ],
      ],
    },
    {
      key: "quien",
      title: "¿Nosotros, vosotros o ellos?",
      description: "Arrastra cada frase a su grupo.",
      rows: [
        [
          group([["### nosotros"], [pic("persona-nosotros-q")]], { id: "g-nos" }),
          group([["### vosotros"], [pic("persona-vosotros-q")]], { id: "g-vos" }),
          group([["### ellos"], [pic("persona-ellos-q")]], { id: "g-ellos" }),
        ],
        ["se duchan", "nos peinamos", "os laváis"].map((w) => word(w)),
        ["os levantáis", "se bañan", "nos miramos"].map((w) => word(w)),
        ["nos duchamos", "os peináis", "se levantan"].map((w) => word(w)),
        [
          classify({
            categories: [["g-nos", "nos peinamos", "nos miramos", "nos duchamos"], ["g-vos", "os laváis", "os levantáis", "os peináis"], ["g-ellos", "se duchan", "se bañan", "se levantan"]],
            explanation: "¡Genial! Nos …-mos, os …-áis, se …-n.",
          }),
        ],
      ],
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "Con «nosotros» y «vosotros», el verbo es diferente.",
      vocab: [
        ["nos despertamos", "ne trezim", "we wake up"], ["me siento", "mă așez", "I sit down"], ["nos sentamos", "ne așezăm", "we sit down"],
        ["nos acostamos", "ne culcăm", "we go to bed"], ["nos vestimos", "ne îmbrăcăm", "we get dressed"],
      ],
      rows: [
        [
          group([[pic("rutina-despertarse")], ["### despertarse"], ["yo me desp**ie**rto\nellos se desp**ie**rtan", "nosotros nos desp**e**rtamos\nvosotros os desp**e**rtáis"]]),
          group([[pic("reflexivo-sentarse")], ["### sentarse"], ["yo me s**ie**nto\nellos se s**ie**ntan", "nosotros nos s**e**ntamos\nvosotros os s**e**ntáis"]]),
        ],
        [
          group([[pic("rutina-acostarse")], ["### acostarse"], ["yo me ac**ue**sto\nellos se ac**ue**stan", "nosotros nos ac**o**stamos\nvosotros os ac**o**stáis"]]),
          group([[pic("rutina-vestirse")], ["### vestirse"], ["yo me v**i**sto\nellos se v**i**sten", "nosotros nos v**e**stimos\nvosotros os v**e**stís"]]),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "¿Qué palabra es correcta?",
      rows: [
        ...askRow([
          ["q1", [[pic("reflexivo-afeitarse")], ["Martin ___."]], ["se afeita", "me afeito", "se peina"], [1, 0, 2], "Con Martin, «se»: Martin se afeita."],
          ["q2", [[pic("juntos-peinarse")], ["Paula y su amiga ___."]], ["se peinan", "se peina", "nos peinamos"], [1, 2, 0], "Son dos, ellas: se peinan."],
          ["q3", [[pic("juntos-sentarse")], ["— Martin y yo ___ en el jardín."]], ["nos sentamos", "nos sientamos", "se sientan"], [2, 1, 0], "Martin y yo = nosotros: nos sentamos."],
        ]),
        ...askRow([
          ["q4", [[pic("reflexivo-maquillarse")], ["— Yo ___."]], ["me maquillo", "se maquilla", "me baño"], [0, 2, 1], "Con «yo», «me» y -o: me maquillo."],
          ["q5", [[pic("rutina-acostarse")], ["— ¿A qué hora ___ vosotros?"]], ["os acostáis", "te acuestas", "os acuestáis"], [2, 0, 1], "Con «vosotros», «os»: os acostáis."],
          ["q6", [[pic("noreflexivo-lavar-coche")], ["Martin ___."]], ["lava el coche", "se lava", "me lavo"], [1, 2, 0], "Martin lava una cosa, el coche: sin «se»."],
        ]),
      ],
    },
    {
      key: "ordena-la-frase",
      title: "Ordena la frase",
      description: "Pon las palabras en orden.",
      rows: [
        [group([["Yo **me** levanto. → Yo **no me** levanto."]])],
        ["levantamos", "Nosotros", "a las ocho.", "nos"].map((w) => word(w, { size: "LARGE" })),
        [sort({ items: ["Nosotros", "nos", "levantamos", "a las ocho."], explanation: "Primero «nos», después el verbo: nos levantamos." })],
        ["me", "afeito.", "Yo", "no"].map((w) => word(w, { size: "LARGE" })),
        [sort({ items: ["Yo", "no", "me", "afeito."], explanation: "Con «no»: no + me + verbo." })],
        ["acostáis", "los domingos?", "¿A qué hora", "os"].map((w) => word(w, { size: "LARGE" })),
        [sort({ items: ["¿A qué hora", "os", "acostáis", "los domingos?"], explanation: "¡Muy bien! En la pregunta también: os + verbo." })],
      ],
      vocab: [["los domingos", "duminica (în fiecare duminică)", "on Sundays"], ["también", "și, de asemenea", "also, too"]],
    },
    {
      key: "en-el-hotel",
      title: "En el hotel",
      description: "Un camarero habla con Paula y Martin. Ordena las frases.",
      vocab: [["mañana", "mâine", "tomorrow"], ["¡Buen viaje!", "Drum bun!", "Have a good trip!"]],
      rows: [
        [pic("cosa-hotel")],
        ...[2, 4, 1, 0, 3].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Perfecto! ¿Os levantáis? → Nos levantamos. ¿Desayunáis? → Desayunamos." })],
      ],
    },
    {
      key: "un-dia-en-sevilla",
      title: "Un día en Sevilla",
      description: "Lee y elige.",
      vocab: [["los dos", "amândoi", "both"], ["pasean", "se plimbă", "they go for a walk"], ["¿Quién?", "Cine?", "Who?"], ["¿Dónde?", "Unde?", "Where?"]],
      rows: [
        [
          pic("juntos-sentarse"),
          group([["Paula y Martin **se levantan** a las ocho.\nMartin **se ducha** y **se afeita**. Paula **se peina** y **se maquilla**.\nPor la tarde, los dos pasean y **se sientan** en el jardín del hotel.\nPor la noche, **se acuestan** a las once."]]),
        ],
        ...askRow([
          ["r1", [["### ¿Quién se afeita?"]], ["Martin", "Paula", "los dos"], [1, 0, 2], "Martin se ducha y se afeita."],
          ["r2", [["### ¿Quién se levanta a las ocho?"]], ["los dos", "Paula", "Martin"], [1, 2, 0], "Paula y Martin se levantan a las ocho."],
        ]),
        ...askRow([
          ["r3", [["### ¿Dónde se sientan?"]], ["en el jardín", "en la playa", "en el tren"], [2, 0, 1], "Se sientan en el jardín del hotel."],
          ["r4", [["### ¿A qué hora se acuestan?"]], ["a las once", "a las ocho", "a las doce"], [0, 2, 1], "Por la noche, se acuestan a las once."],
        ]),
      ],
    },
    {
      key: "escribe",
      title: "Escribe el verbo",
      description: "Mira el dibujo y escribe dos palabras: me lavo, te lavas…",
      rows: [
        ...[
          [["reflexivo-peinarse", "Yo ___. (peinarse)"], ["reflexivo-lavarse", "Martin ___. (lavarse)"], ["juntos-dientes", "Nosotros ___ los dientes. (lavarse)"], ["reflexivo-mirarse", "¿Tú ___ en el espejo? (mirarse)"]],
          [["juntos-peinarse", "Ellas ___. (peinarse)"], ["reflexivo-banarse", "El chico ___. (bañarse)"], ["juntos-sentarse", "Paula y yo ___. (sentarse)"], ["rutina-levantarse", "¿Vosotros ___ a las siete? (levantarse)"]],
        ].map((row) => row.map(([x, text]) => group([[pic(x)], [box(text, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-reflexivo-peinarse", "me peino"], ["w-reflexivo-lavarse", "se lava"], ["w-juntos-dientes", "nos lavamos"], ["w-reflexivo-mirarse", "te miras"],
              ["w-juntos-peinarse", "se peinan"], ["w-reflexivo-banarse", "se baña"], ["w-juntos-sentarse", "nos sentamos"], ["w-rutina-levantarse", "os levantáis"],
            ],
            explanation: "¡Genial! Primero mira quién es; después, me, te, se, nos, os o se y el verbo.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira quién es y mira la palabra antes del verbo.",
      vocab: [["antes de", "înainte de", "before"]],
      rows: [
        [pic("juntos-dientes"), pic("noreflexivo-peinar-gata"), pic("rutina-vestirse-martin")],
        [
          findErrors({
            prompt: "Toca las cuatro frases que están mal.",
            items: ["Nosotros se lavamos los dientes", "Paula peina a Chica", "Vosotros os sentáis en el sofá", "Martin viste se", "Yo me no maquillo", "Ellos se acuestan a las once", "Vosotros nos ducháis", "Yo no me afeito"],
            errors: {
              "Nosotros se lavamos los dientes": "Nosotros nos lavamos los dientes", "Martin viste se": "Martin se viste",
              "Yo me no maquillo": "Yo no me maquillo", "Vosotros nos ducháis": "Vosotros os ducháis",
            },
            explanation: "Nosotros nos…, vosotros os… Y siempre antes del verbo: se viste, no me maquillo.",
          }),
        ],
        ["Nosotros se lavamos los dientes", "Paula peina a Chica"].map(slate),
        ["Vosotros os sentáis en el sofá", "Martin viste se"].map(slate),
        ["Yo me no maquillo", "Ellos se acuestan a las once"].map(slate),
        ["Vosotros nos ducháis", "Yo no me afeito"].map(slate),
      ],
    },
  ],
};

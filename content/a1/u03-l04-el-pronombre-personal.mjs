// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 4: El pronombre personal — Yo, tú, él, ella, nosotros, vosotros, ellos, ellas.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// What the picture shows, without its pronoun (it is the answer).
const ALT = {
  yo: "Paula habla. La luz está en Paula", tu: "Paula habla con Martin. La luz está en Martin",
  el: "Paula habla con Chica. La luz está en Martin, lejos", ella: "Martin habla con Chica. La luz está en Paula, lejos",
  nosotros: "Paula habla. La luz está en Paula y Martin", nosotras: "Paula habla. La luz está en Paula y una amiga",
  vosotros: "Paula habla con Martin y una amiga. La luz está en los dos", vosotras: "Martin habla con Paula y una amiga. La luz está en las dos",
  ellos: "Paula habla con Chica. La luz está en Martin y una amiga, lejos", ellas: "Martin habla con Chica. La luz está en Paula y una amiga, lejos",
  usted: "Paula habla con un señor mayor. La luz está en el señor", ustedes: "Paula habla con una señora y un señor mayores. La luz está en los dos",
};
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const who = (p) => img(`persona-${plain(p)}`, `${ALT[plain(p)]}: «${p}»`);
const whoQ = (p) => img(`persona-${plain(p)}-q`, ALT[plain(p)]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (p) => card({ img: `persona-${plain(p)}-q`, alt: ALT[plain(p)], label: "¿Quién?" }, p, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const TALK = [
  "— ¡Buenas tardes! ¿De dónde son ustedes?", "— Nosotros somos de Rumanía. ¿Y usted? ¿Es de Madrid?", "— No, yo soy de Sevilla. ¿Son ustedes turistas?",
  "— Yo soy turista y ella es profesora de español.", "— ¡Qué bien! Su habitación es la 15.", "— ¡Gracias! ¡Hasta luego!",
];

export default {
  lesson: "9de5318f-69fd-4d76-8204-41d87b0e2e4a",
  pages: [
    {
      key: "una-persona",
      title: "Yo, tú, él, ella",
      description: "",
      slide: true,
      vocab: [["yo", "eu", "I"], ["tú", "tu", "you"], ["él", "el", "he"], ["ella", "ea", "she"], ["la persona", "persoana", "the person"], ["la luz", "lumina", "the light"]],
      rows: [["yo", "tú"].map(who), ["él", "ella"].map(who)],
    },
    {
      key: "dos-o-mas",
      title: "Dos personas o más",
      description: "Mira la luz amarilla: ¿quiénes son?",
      vocab: [
        ["nosotros", "noi", "we"], ["nosotras", "noi (doar femei)", "we (only women)"], ["vosotros", "voi", "you (plural)"], ["vosotras", "voi (doar femei)", "you (plural, only women)"],
        ["ellos", "ei", "they"], ["ellas", "ele", "they (only women)"], ["¿Quiénes?", "Cine? (mai mulți)", "Who? (plural)"],
      ],
      rows: [
        ["nosotros", "vosotros", "ellos"].map(who),
        ["nosotras", "vosotras", "ellas"].map(who),
        ["Dos mujeres: nosotr**as**, vosotr**as**, ell**as**. Un hombre y una mujer: nosotr**os**, vosotr**os**, ell**os**."],
      ],
    },
    {
      key: "tarjetas",
      title: "¿Quién?",
      description: "Mira la luz y di la palabra. Después, toca la tarjeta.",
      rows: [["él", "nosotros", "tú", "ellas"].map(flip), ["vosotros", "yo", "ellos", "ella"].map(flip)],
    },
    {
      key: "uno-o-mas",
      title: "¿Una persona o más?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [group([["### Una persona"]], { id: "g-uno" }), group([["### Dos o más"]], { id: "g-dos" })],
        ["ellos", "yo", "nosotras", "él"].map((w) => word(w)),
        ["tú", "vosotros", "ella", "ellas"].map((w) => word(w)),
        [
          classify({
            categories: [["g-uno", "yo", "él", "tú", "ella"], ["g-dos", "ellos", "nosotras", "vosotros", "ellas"]],
            explanation: "¡Muy bien! Las palabras con -os y -as son para dos personas o más.",
          }),
        ],
      ],
    },
    {
      key: "la-familia",
      title: "Mi abuelo = él",
      description: "Arrastra cada palabra a su grupo.",
      vocab: [["mis padres", "părinții mei", "my parents"], ["mis hermanas", "surorile mele", "my sisters"]],
      rows: [
        [group([["### él"]], { id: "g-el" }), group([["### ella"]], { id: "g-ella" }), group([["### ellos"]], { id: "g-ellos" }), group([["### ellas"]], { id: "g-ellas" })],
        ["mi abuelo", "mis padres", "mi tía", "Paula y Chica"].map((w) => word(w)),
        ["Paula y Martin", "mi madre", "mis hermanas", "Martin"].map((w) => word(w)),
        [
          classify({
            categories: [["g-el", "mi abuelo", "Martin"], ["g-ella", "mi tía", "mi madre"], ["g-ellos", "mis padres", "Paula y Martin"], ["g-ellas", "Paula y Chica", "mis hermanas"]],
            explanation: "¡Genial! Mi padre y mi madre: ellos. Mi madre y mi tía: ellas.",
          }),
        ],
      ],
    },
    {
      key: "tu-o-usted",
      title: "¿Tú o usted?",
      description: "",
      slide: true,
      vocab: [
        ["usted", "dumneavoastră (o persoană)", "you (formal, one person)"], ["ustedes", "dumneavoastră (mai multe persoane)", "you (formal, plural)"],
        ["el señor", "domnul", "the gentleman, Mr"], ["la señora", "doamna", "the lady, Mrs"], ["los señores", "domnii, domnul și doamna", "Mr and Mrs, gentlemen"],
      ],
      rows: [
        [
          group([[who("tú")], ["Un amigo: **tú**"]]),
          group([[who("usted")], ["Un señor mayor: **usted**"]]),
          group([[who("vosotros")], ["Dos amigos: **vosotros**"]]),
          group([[who("ustedes")], ["Dos señores: **ustedes**"]]),
        ],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["usted", "nosotras", "tú"].map(whoQ),
        ["vosotras", "ustedes", "ellos"].map(whoQ),
        ["ustedes", "tú", "vosotras"].map((w) => word(w)),
        ["ellos", "usted", "nosotras"].map((w) => word(w)),
        [match({ pairs: ["usted", "nosotras", "tú", "vosotras", "ustedes", "ellos"].map((p) => [`persona-${plain(p)}-q`, p]), explanation: "¡Perfecto! Hablo con un amigo: tú. Hablo con un señor mayor: usted." })],
      ],
    },
    {
      key: "el-verbo-ser",
      title: "El verbo ser",
      description: "",
      slide: true,
      vocab: [["nosotros somos", "noi suntem", "we are"], ["vosotros sois", "voi sunteți", "you are (plural)"], ["ellos son", "ei sunt", "they are"], ["usted es", "dumneavoastră sunteți", "you are (formal)"], ["ustedes son", "dumneavoastră sunteți (plural)", "you are (formal, plural)"]],
      rows: [
        [
          group([["## Una persona"], ["yo **soy**\ntú **eres**\nél, ella, usted **es**"]]),
          group([["## Dos o más"], ["nosotros, nosotras **somos**\nvosotros, vosotras **sois**\nellos, ellas, ustedes **son**"]]),
        ],
        ["**Yo soy** de Rumanía. = **Soy** de Rumanía."],
      ],
    },
    {
      key: "soy-eres-es",
      title: "¿Soy, eres, es…?",
      description: "Arrastra el verbo a su lugar.",
      vocab: [["el / la turista", "turistul / turista", "the tourist"]],
      rows: [
        ...[[["yo", "Yo ___ Paula."], ["tú", "Tú ___ Martin."], ["él", "Él ___ alto."]], [["nosotros", "Nosotros ___ de Rumanía."], ["vosotros", "Vosotros ___ turistas."], ["ellas", "Ellas ___ simpáticas."]]]
          .map((r) => r.map(([p, t]) => group([[whoQ(p)], [box(t, { id: `s-${plain(p)}` })]]))),
        [group([["son", "eres", "somos", "es", "sois", "soy"].map((w) => word(w))])],
        [
          drag({
            items: ["son", "eres", "somos", "es", "sois", "soy"],
            targets: [["s-yo", "soy"], ["s-tu", "eres"], ["s-el", "es"], ["s-nosotros", "somos"], ["s-vosotros", "sois"], ["s-ellas", "son"]],
            explanation: "¡Muy bien! Soy, eres, es, somos, sois, son.",
          }),
        ],
      ],
    },
    {
      key: "que-pregunta",
      title: "¿Con quién habla Paula?",
      description: "Lee el saludo y elige la palabra.",
      rows: [
        ...askRow([
          ["p1", [["### — ¡Hola, Martin!\n¿De dónde eres ___?"]], ["tú", "usted", "vosotros"], [1, 0, 2], "Martin es un amigo: tú eres."],
          ["p2", [["### — Buenos días, señor López.\n¿De dónde es ___?"]], ["usted", "tú", "ustedes"], [2, 1, 0], "Con un señor: usted es."],
        ]),
        ...askRow([
          ["p3", [["### — ¡Hola, Martin y Ana!\n¿De dónde sois ___?"]], ["vosotros", "tú", "ellos"], [0, 1, 2], "Dos amigos: vosotros sois."],
          ["p4", [["### — Buenas tardes, señores.\n¿De dónde son ___?"]], ["ustedes", "vosotros", "usted"], [1, 2, 0], "Con dos señores: ustedes son."],
        ]),
      ],
    },
    {
      key: "sin-pronombre",
      title: "¿Quién habla? ¿De quién?",
      description: "No hay pronombre. Mira el verbo y une.",
      vocab: [["el pronombre", "pronumele", "the pronoun"]],
      rows: [
        [
          group([[word("Somos de Bucarest.")], [word("Eres muy alto.")], [word("Soy profesora.")], [word("Son turistas.")], [word("¿Sois hermanos?")]]),
          group([[slate("yo")], [slate("ellos")], [slate("vosotros")], [slate("nosotros")], [slate("tú")]]),
        ],
        [
          match({
            pairs: [["Somos de Bucarest.", "nosotros"], ["Eres muy alto.", "tú"], ["Soy profesora.", "yo"], ["Son turistas.", "ellos"], ["¿Sois hermanos?", "vosotros"]],
            explanation: "¡Genial! El verbo dice quién es: somos → nosotros.",
          }),
        ],
      ],
    },
    {
      key: "en-el-hotel",
      title: "En el hotel",
      description: "Paula y Martin están en un hotel. Ordena las frases.",
      vocab: [["la habitación", "camera", "the room"], ["¡Qué bien!", "Ce bine!", "How nice!"], ["Gracias", "Mulțumesc", "Thank you"], ["su habitación", "camera dumneavoastră", "your room (formal)"]],
      rows: [
        [img("hotel-recepcion", "Paula y Martin, con dos maletas, hablan con una mujer en un hotel")],
        ...[3, 0, 5, 2, 4, 1].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! En un hotel hablamos con «usted» y «ustedes»." })],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe el pronombre.",
      rows: [
        ...[
          [["ella", "___ es profesora."], ["nosotros", "___ somos amigos."], ["yo", "___ soy de Rumanía."], ["usted", "¿Es ___ español?"]],
          [["ellos", "___ son turistas."], ["tú", "¿Eres ___ Martin?"], ["vosotras", "¿Sois ___ hermanas?"], ["él", "___ es informático."]],
        ].map((r) => r.map(([p, t]) => group([[whoQ(p)], [box(t, { id: `e-${plain(p)}` })]]))),
        [
          blanks({
            blanks: ["ella", "nosotros", "yo", "usted", "ellos", "tú", "vosotras", "él"].map((p) => [`e-${plain(p)}`, p]),
            explanation: "¡Perfecto! «Tú» y «él» llevan acento.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira la persona y mira el verbo.",
      rows: [
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Nosotros somos de Rumanía", "Vosotros son turistas", "Ella es mi tía", "Paula y yo son amigos", "Usted eres el profesor", "Ellos son mis padres"],
            errors: { "Vosotros son turistas": "Vosotros sois turistas", "Paula y yo son amigos": "Paula y yo somos amigos", "Usted eres el profesor": "Usted es el profesor" },
            explanation: "Vosotros sois. Paula y yo = nosotros somos. Usted es.",
          }),
        ],
        ["Nosotros somos de Rumanía", "Vosotros son turistas"].map(slate),
        ["Ella es mi tía", "Paula y yo son amigos"].map(slate),
        ["Usted eres el profesor", "Ellos son mis padres"].map(slate),
      ],
    },
  ],
};

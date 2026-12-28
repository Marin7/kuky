// A1 · Unidad 1 (Somos familia) · Lección 6: Países y nacionalidades — Ocho países y sus nacionalidades (masculino y femenino).
import { img, btn, box, group, choice, drag, match, classify, blanks, findErrors } from "../lib/blocks.mjs";

// Flag pictures (bandera-<slug>). `alt` names only the colours, so the picture never gives the answer away.
const FLAG = {
  espana: "Una bandera roja y amarilla",
  rumania: "Una bandera azul, amarilla y roja",
  francia: "Una bandera azul, blanca y roja",
  italia: "Una bandera verde, blanca y roja",
  alemania: "Una bandera negra, roja y amarilla",
  portugal: "Una bandera verde y roja con un escudo",
  mexico: "Una bandera verde, blanca y roja con un dibujo en el centro",
  argentina: "Una bandera azul claro y blanca con un sol",
};
const flag = (slug, o) => img(`bandera-${slug}`, FLAG[slug], o);
const country = (slug, name, nat) => group([[flag(slug)], [`### ${name}\n${nat}`]]);

export default {
  lesson: "6336b8eb-d34c-470d-8b6c-e3f7e27be597",
  pages: [
    {
      key: "paises-1",
      title: "Países y nacionalidades (1)",
      description: "",
      slide: true,
      vocab: [
        ["el país", "țara", "country"],
        ["la nacionalidad", "naționalitatea", "nationality"],
        ["Soy de…", "Sunt din…", "I'm from…"],
        ["España", "Spania", "Spain"],
        ["español / española", "spaniol / spaniolă", "Spanish"],
        ["Rumanía", "România", "Romania"],
        ["rumano / rumana", "român / româncă", "Romanian"],
        ["Francia", "Franța", "France"],
        ["francés / francesa", "francez / franțuzoaică", "French"],
        ["Italia", "Italia", "Italy"],
        ["italiano / italiana", "italian / italiancă", "Italian"],
      ],
      rows: [
        ["## ¿De dónde eres?\nMartin es de Rumanía: es **rumano**. Paula es de Rumanía: es **rumana**."],
        [
          country("espana", "España", "español · española"),
          country("rumania", "Rumanía", "rumano · rumana"),
          country("francia", "Francia", "francés · francesa"),
          country("italia", "Italia", "italiano · italiana"),
        ],
      ],
    },
    {
      key: "paises-2",
      title: "Países y nacionalidades (2)",
      description: "",
      slide: true,
      vocab: [
        ["Alemania", "Germania", "Germany"],
        ["alemán / alemana", "german / germană", "German"],
        ["Portugal", "Portugalia", "Portugal"],
        ["portugués / portuguesa", "portughez / portugheză", "Portuguese"],
        ["México", "Mexic", "Mexico"],
        ["mexicano / mexicana", "mexican / mexicană", "Mexican"],
        ["Argentina", "Argentina", "Argentina"],
        ["argentino / argentina", "argentinian / argentiniancă", "Argentinian"],
        ["masculino", "masculin", "masculine"],
        ["femenino", "feminin", "feminine"],
      ],
      rows: [
        ["## Masculino → femenino\nitalian**o** → italian**a** · alemá**n** → alema**na** · portugué**s** → portugue**sa**"],
        [
          country("alemania", "Alemania", "alemán · alemana"),
          country("portugal", "Portugal", "portugués · portuguesa"),
          country("mexico", "México", "mexicano · mexicana"),
          country("argentina", "Argentina", "argentino · argentina"),
        ],
      ],
    },
    {
      key: "que-pais",
      title: "¿Qué país es?",
      description: "Haz clic en una bandera y después en su país.",
      rows: [
        [flag("espana"), flag("rumania"), flag("francia"), flag("italia")],
        [flag("alemania"), flag("portugal"), flag("mexico"), flag("argentina")],
        [btn("Italia"), btn("México"), btn("Rumanía"), btn("Alemania")],
        [btn("Argentina"), btn("España"), btn("Portugal"), btn("Francia")],
        [
          match({
            pairs: [
              ["bandera-espana", "España"], ["bandera-rumania", "Rumanía"], ["bandera-francia", "Francia"], ["bandera-italia", "Italia"],
              ["bandera-alemania", "Alemania"], ["bandera-portugal", "Portugal"], ["bandera-mexico", "México"], ["bandera-argentina", "Argentina"],
            ],
            explanation: "¡Muy bien! Ya conoces las banderas de ocho países.",
          }),
        ],
      ],
    },
    {
      key: "pais-nacionalidad",
      title: "El país y la nacionalidad",
      description: "Arrastra la nacionalidad a su país.",
      rows: [
        [
          group([["### Francia"], [box("", { id: "n-francia" })]]),
          group([["### Italia"], [box("", { id: "n-italia" })]]),
          group([["### Alemania"], [box("", { id: "n-alemania" })]]),
        ],
        [
          group([["### Portugal"], [box("", { id: "n-portugal" })]]),
          group([["### México"], [box("", { id: "n-mexico" })]]),
          group([["### Argentina"], [box("", { id: "n-argentina" })]]),
        ],
        [
          group([[
            btn("alemán", { color: "blue" }), btn("argentino", { color: "blue" }), btn("francés", { color: "blue" }), btn("español", { color: "blue" }),
          ], [
            btn("mexicano", { color: "blue" }), btn("rumano", { color: "blue" }), btn("italiano", { color: "blue" }), btn("portugués", { color: "blue" }),
          ]]),
        ],
        [
          drag({
            items: ["alemán", "argentino", "francés", "español", "mexicano", "rumano", "italiano", "portugués"],
            targets: [["n-francia", "francés"], ["n-italia", "italiano"], ["n-alemania", "alemán"], ["n-portugal", "portugués"], ["n-mexico", "mexicano"], ["n-argentina", "argentino"]],
            explanation: "¡Perfecto! Francia → francés, Italia → italiano, Alemania → alemán, Portugal → portugués, México → mexicano, Argentina → argentino.",
          }),
        ],
      ],
    },
    {
      key: "rumano-rumana",
      title: "¿Rumano o rumana?",
      description: "Elige la respuesta.",
      rows: [
        [img("paula", "Paula, la profesora, sonríe"), img("martin", "Martin, un chico con barba que sonríe")],
        ...choice("Paula es de Rumanía. Paula es…", ["*rumana", "rumano"], "Paula es una mujer: rumana, con -a."),
        ...choice("Martin es de Rumanía. ¿Es español?", ["*No, es rumano.", "Sí, es español."], "Martin es de Rumanía, no de España: es rumano."),
        ...choice("Paula vive en Bucarest. ¿Es italiana?", ["*No, es rumana.", "Sí, es italiana."], "Paula es de Rumanía: es rumana."),
      ],
    },
    {
      key: "masculino-femenino",
      title: "¿Masculino o femenino?",
      description: "Arrastra cada nacionalidad a su grupo.",
      vocab: [
        ["masculino", "masculin", "masculine"],
        ["femenino", "feminin", "feminine"],
      ],
      rows: [
        [group([["### Masculino"], [img("martin", "Martin, un chico con barba que sonríe")]], { id: "g-masc" }), group([["### Femenino"], [img("paula", "Paula, la profesora, sonríe")]], { id: "g-fem" })],
        [btn("español", { color: "blue" }), btn("francesa", { color: "blue" }), btn("italiano", { color: "blue" }), btn("alemana", { color: "blue" })],
        [btn("portugués", { color: "blue" }), btn("mexicana", { color: "blue" }), btn("argentino", { color: "blue" }), btn("rumana", { color: "blue" })],
        [
          classify({
            prompt: "¿Es masculino o femenino?",
            categories: [["g-masc", "español", "italiano", "portugués", "argentino"], ["g-fem", "francesa", "alemana", "mexicana", "rumana"]],
            explanation: "El femenino termina en -a: francesa, alemana, mexicana, rumana.",
          }),
        ],
      ],
    },
    {
      key: "soy",
      title: "Mira la bandera",
      description: "Mira la bandera y escribe la nacionalidad.",
      rows: [
        [
          group([[flag("italia")], [box("Soy ___.", { id: "b-italia" })]]),
          group([[flag("alemania")], [box("Soy ___.", { id: "b-alemania" })]]),
          group([[flag("espana")], [box("Soy ___.", { id: "b-espana" })]]),
        ],
        [
          group([[flag("mexico")], [box("Soy ___.", { id: "b-mexico" })]]),
          group([[flag("francia")], [box("Soy ___.", { id: "b-francia" })]]),
          group([[flag("rumania")], [box("Soy ___.", { id: "b-rumania" })]]),
        ],
        [
          blanks({
            blanks: [
              ["b-italia", "italiano", "italiana"], ["b-alemania", "alemán", "alemana"], ["b-espana", "español", "española"],
              ["b-mexico", "mexicano", "mexicana"], ["b-francia", "francés", "francesa"], ["b-rumania", "rumano", "rumana"],
            ],
            explanation: "¡Muy bien! Italia → italiano, Alemania → alemán, España → español, México → mexicano, Francia → francés, Rumanía → rumano.",
          }),
        ],
      ],
    },
    {
      key: "martin-se-presenta",
      title: "Martin se presenta",
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), "### Martin dice:\n¿Qué está mal?"],
        [
          findErrors({
            prompt: "Toca las dos palabras que están mal.",
            items: ["Hola", "soy-1", "Martin", "soy-2", "de", "Francia", "Paula", "es", "rumano"],
            errors: { Francia: "Rumanía", rumano: "rumana" },
            explanation: "Martin es de Rumanía, y Paula es una mujer: es rumana.",
          }),
        ],
        [
          btn("Hola", { color: "slate", size: "LARGE" }),
          btn("soy", { color: "slate", size: "LARGE", id: "soy-1" }),
          btn("Martin", { color: "slate", size: "LARGE" }),
        ],
        [
          btn("soy", { color: "slate", size: "LARGE", id: "soy-2" }),
          btn("de", { color: "slate", size: "LARGE" }),
          btn("Francia", { color: "slate", size: "LARGE" }),
        ],
        [
          btn("Paula", { color: "slate", size: "LARGE" }),
          btn("es", { color: "slate", size: "LARGE" }),
          btn("rumano", { color: "slate", size: "LARGE" }),
        ],
      ],
    },
  ],
};

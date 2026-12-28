// A1 · Unidad 1 (Somos familia) · Lección 9: La familia real española — Quién es quién en la familia real de España.
import { img, btn, box, group, card, choice, question, drag, match, sort, classify, blanks, findErrors } from "../lib/blocks.mjs";

// alt texts describe the person without the name or the title, so they never give the answer away.
const WHO = {
  "juan-carlos": "Un hombre mayor con poco pelo",
  "reina-sofia": "Una mujer mayor con ropa violeta",
  felipe: "Un hombre con barba y ropa azul",
  letizia: "Una mujer con el pelo largo y ropa roja",
  leonor: "Una chica rubia con el pelo largo",
  "infanta-sofia": "Una chica con coleta y ropa verde",
};
const THING = {
  rey: "Un hombre con barba y una corona",
  reina: "Una mujer con el pelo largo y una corona",
  princesa: "Una chica rubia con una corona pequeña",
  corona: "Un objeto de oro para la cabeza",
  palacio: "Un edificio muy grande con una bandera",
  trono: "Una silla roja y dorada",
};
const who = (slug, o) => img(`realeza-${slug}`, WHO[slug], o);
const thing = (slug) => img(`realeza-${slug}`, THING[slug]);
const person = (slug, name, title) => group([[who(slug)], [`### ${name}\n${title}`]]);
const flip = (slug, back, color) => card({ img: `realeza-${slug}`, alt: THING[slug] }, back, { color });
const TREE = img("realeza-arbol", "Árbol de la familia: Juan Carlos y Sofía; Felipe y Letizia; Leonor y Sofía");
const slate = (label) => btn(label, { color: "slate" });

export default {
  lesson: "cbf03e3d-0bcc-481a-b65b-64fb6eb49ae4",
  pages: [
    {
      key: "arbol",
      title: "La familia real española",
      description: "",
      vocab: [
        ["la familia real", "familia regală", "royal family"],
        ["el rey", "regele", "king"],
        ["la reina", "regina", "queen"],
        ["la mujer", "soția; femeia", "wife; woman"],
        ["la hija / las hijas", "fiica / fiicele", "daughter / daughters"],
        ["los padres", "părinții", "parents"],
        ["dos", "doi / două", "two"],
      ],
      rows: [
        [TREE, "### ¿Quién es quién?\n**Felipe** es el rey de España.\n**Letizia** es la mujer de Felipe.\n**Leonor** y **Sofía** son las hijas de Felipe y Letizia.\n**Juan Carlos** y **Sofía** son los padres de Felipe.\n¡Atención! Hay **dos** Sofías: la abuela y la hija."],
      ],
    },
    {
      key: "quien-es-quien",
      title: "¿Rey, reina o princesa?",
      description: "",
      vocab: [
        ["Felipe VI (sexto)", "Felipe al VI-lea", "Felipe VI (the Sixth)"],
        ["la princesa", "prințesa", "princess"],
        ["la infanta", "infanta (fiica regelui)", "infanta (king's daughter)"],
        ["el rey emérito", "regele emerit (fostul rege)", "king emeritus (former king)"],
        ["la reina emérita", "regina emerită", "queen emerita"],
      ],
      rows: [
        [person("felipe", "Felipe VI", "el rey"), person("letizia", "Letizia", "la reina"), person("leonor", "Leonor", "la princesa")],
        [person("infanta-sofia", "Sofía", "la infanta"), person("juan-carlos", "Juan Carlos", "el rey emérito"), person("reina-sofia", "Sofía", "la reina emérita")],
      ],
    },
    {
      key: "palabras-reales",
      title: "Palabras de reyes",
      description: "Di la palabra y gira la tarjeta.",
      vocab: [
        ["la corona", "coroana", "crown"],
        ["el palacio", "palatul", "palace"],
        ["el trono", "tronul", "throne"],
        ["el Palacio Real", "Palatul Regal", "the Royal Palace"],
      ],
      rows: [
        [flip("rey", "el rey", "blue"), flip("reina", "la reina", "red"), flip("princesa", "la princesa", "blue")],
        [flip("corona", "la corona", "amber"), flip("palacio", "el palacio", "green"), flip("trono", "el trono", "amber")],
        ["El **Palacio Real** está en Madrid. ¡Es muy grande!"],
      ],
    },
    {
      key: "persona-titulo",
      title: "Une la persona y la palabra",
      description: "¿Quién es? Une el dibujo con la palabra.",
      rows: [
        [who("letizia", { caption: "Letizia" }), who("infanta-sofia", { caption: "Sofía" }), who("felipe", { caption: "Felipe" })],
        [who("reina-sofia", { caption: "Sofía" }), who("leonor", { caption: "Leonor" }), who("juan-carlos", { caption: "Juan Carlos" })],
        [btn("el rey"), btn("la princesa"), btn("la reina emérita")],
        [btn("la infanta"), btn("el rey emérito"), btn("la reina")],
        [match({ pairs: [["realeza-letizia", "la reina"], ["realeza-infanta-sofia", "la infanta"], ["realeza-felipe", "el rey"], ["realeza-reina-sofia", "la reina emérita"], ["realeza-leonor", "la princesa"], ["realeza-juan-carlos", "el rey emérito"]], explanation: "¡Muy bien! Leonor es la princesa y Sofía, su hermana, es la infanta." })],
      ],
    },
    {
      key: "el-la-real",
      title: "¿El o la?",
      description: "Pon cada palabra en su grupo.",
      slide: true,
      rows: [
        [btn("corona"), btn("rey"), btn("infanta"), btn("trono")],
        [btn("palacio"), btn("reina"), btn("princesa"), btn("familia")],
        [group([["### el"]], { id: "g-el" }), group([["### la"]], { id: "g-la" })],
        [classify({ categories: [["g-el", "rey", "trono", "palacio"], ["g-la", "corona", "infanta", "reina", "princesa", "familia"]], explanation: "Palabras con -o: el trono, el palacio. Con -a: la corona, la reina. ¡Y el rey!" })],
      ],
    },
    {
      key: "relaciones",
      title: "¿Padre, madre o hermana?",
      description: "Mira el árbol y arrastra la palabra a su frase.",
      vocab: [["el árbol", "arborele", "tree"]],
      rows: [
        [TREE],
        [group([[btn("abuela"), btn("padre"), btn("hermana")], [btn("hijo"), btn("madre"), btn("abuelo")]])],
        [box("Felipe es el ___ de Leonor."), box("Letizia es la ___ de Leonor.")],
        [box("La infanta Sofía es la ___ de Leonor."), box("Juan Carlos es el ___ de Leonor.")],
        [box("La reina Sofía es la ___ de Leonor."), box("Felipe es el ___ de Juan Carlos.")],
        [drag({ items: ["abuela", "padre", "hermana", "hijo", "madre", "abuelo"], targets: [["Felipe es el ___ de Leonor.", "padre"], ["Letizia es la ___ de Leonor.", "madre"], ["La infanta Sofía es la ___ de Leonor.", "hermana"], ["Juan Carlos es el ___ de Leonor.", "abuelo"], ["La reina Sofía es la ___ de Leonor.", "abuela"], ["Felipe es el ___ de Juan Carlos.", "hijo"]], explanation: "¡Perfecto! Felipe es padre de Leonor y también hijo de Juan Carlos." })],
      ],
    },
    {
      key: "mira-arbol",
      title: "Mira el árbol",
      description: "Elige la respuesta correcta.",
      rows: [
        [TREE],
        ...choice("¿Quién es la mujer de Felipe?", ["Leonor", "*Letizia", "La reina emérita"], "Letizia es la mujer de Felipe y la reina de España."),
        ...choice("¿Cuántas hijas tiene Felipe?", ["Una", "*Dos", "Tres"], "Felipe tiene dos hijas: Leonor y Sofía."),
        ...choice("¿Quiénes son los abuelos de Leonor?", ["Felipe y Letizia", "Felipe y Sofía", "*Juan Carlos y Sofía"], "Juan Carlos y Sofía son los padres de Felipe y los abuelos de Leonor."),
      ],
    },
    {
      key: "quien-soy",
      title: "¿Quién soy?",
      description: "Lee y toca el dibujo correcto.",
      vocab: [["leer", "a citi", "to read"], ["el dibujo", "desenul", "drawing"], ["mi", "meu / mea", "my"], ["la nieta", "nepoata (de bunic)", "granddaughter"]],
      rows: [
        [question({ prompt: "«Soy la reina. Leonor es mi hija.»", answers: ["q1-a", "q1-b", "q1-c"], correct: "q1-b", explanation: "Es Letizia: la reina y la madre de Leonor." })],
        [who("leonor", { id: "q1-a" }), who("letizia", { id: "q1-b" }), who("felipe", { id: "q1-c" })],
        [question({ prompt: "«Soy el padre de Felipe. Tengo una nieta, Leonor.»", answers: ["q2-a", "q2-b", "q2-c"], correct: "q2-c", explanation: "Es Juan Carlos: el padre de Felipe y el abuelo de Leonor." })],
        [who("felipe", { id: "q2-a" }), who("reina-sofia", { id: "q2-b" }), who("juan-carlos", { id: "q2-c" })],
        [question({ prompt: "«Soy la princesa. Mi hermana es Sofía.»", answers: ["q3-a", "q3-b", "q3-c"], correct: "q3-a", explanation: "Es Leonor: la princesa y la hermana de Sofía." })],
        [who("leonor", { id: "q3-a" }), who("infanta-sofia", { id: "q3-b" }), who("letizia", { id: "q3-c" })],
      ],
    },
    {
      key: "la-foto",
      title: "Una foto del rey",
      description: "Paula y Martin miran una foto. Pon la conversación en orden.",
      vocab: [["Mira la foto", "Uită-te la poză", "Look at the photo"], ["¿Tiene hijos?", "Are copii?", "Does he have children?"], ["del (de + el)", "al / a (de + el)", "of the"]],
      rows: [
        [img("realeza-foto", "Paula y Martin; en la pared, una foto de un hombre con corona")],
        [btn("— Sí, dos hijas: Leonor y Sofía.")],
        [btn("— ¿Quién es?")],
        [btn("— Vive en Madrid.")],
        [btn("— ¡Hola, Martin! Mira la foto.")],
        [btn("— ¿Y dónde vive el rey?")],
        [btn("— Es Felipe, el rey de España.")],
        [btn("— ¿Tiene hijos?")],
        [sort({ items: ["— ¡Hola, Martin! Mira la foto.", "— ¿Quién es?", "— Es Felipe, el rey de España.", "— ¿Tiene hijos?", "— Sí, dos hijas: Leonor y Sofía.", "— ¿Y dónde vive el rey?", "— Vive en Madrid."], explanation: "¡Muy bien! Preguntamos por la persona con «¿Quién es?»." })],
      ],
    },
    {
      key: "escribe-real",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe la palabra.",
      rows: [
        [
          group([[thing("rey")], [box("el r _ _")]]),
          group([[thing("reina")], [box("la r _ _ _ _")]]),
          group([[thing("princesa")], [box("la p _ _ _ _ _ _ _")]]),
        ],
        [
          group([[thing("corona")], [box("la c _ _ _ _ _")]]),
          group([[thing("palacio")], [box("el p _ _ _ _ _ _")]]),
          group([[thing("trono")], [box("el t _ _ _ _")]]),
        ],
        [blanks({ blanks: [["el r _ _", "rey", "el rey"], ["la r _ _ _ _", "reina", "la reina"], ["la p _ _ _ _ _ _ _", "princesa", "la princesa"], ["la c _ _ _ _ _", "corona", "la corona"], ["el p _ _ _ _ _ _", "palacio", "el palacio"], ["el t _ _ _ _", "trono", "el trono"]], explanation: "¡Genial! Ya conoces seis palabras de reyes." })],
      ],
    },
    {
      key: "errores-real",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [TREE],
        [findErrors({ prompt: "Toca las dos frases que están mal.", items: ["Felipe es el rey de España.", "Letizia es la hija de Felipe.", "Leonor tiene una hermana.", "Juan Carlos es el tío de Leonor.", "El Palacio Real está en Madrid."], errors: { "Letizia es la hija de Felipe.": "Letizia es la mujer de Felipe.", "Juan Carlos es el tío de Leonor.": "Juan Carlos es el abuelo de Leonor." }, explanation: "Letizia es la mujer de Felipe, y Juan Carlos es el padre de Felipe: el abuelo de Leonor." })],
        [slate("Felipe es el rey de España.")],
        [slate("Letizia es la hija de Felipe.")],
        [slate("Leonor tiene una hermana.")],
        [slate("Juan Carlos es el tío de Leonor.")],
        [slate("El Palacio Real está en Madrid.")],
      ],
    },
  ],
};

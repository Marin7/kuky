// A1 · Unidad 1 (Somos familia) · Lección 5: La familia y las relaciones personales — Los miembros de la familia: padres, abuelos, hermanos, tíos, primos e hijos.
import { img, btn, box, group, card, choice, drag, match, classify, blanks, findErrors } from "../lib/blocks.mjs";

// Portraits (familia-<x>) teach the word; tree pictures (familia-<x>-q) ring one person in Paula's tree, without words.
// `CLUE` says where that person is in the tree without using the word, so the alt text never gives the answer away.
const LOOK = {
  abuelo: "Un hombre mayor con gafas y bigote gris", abuela: "Una mujer mayor con el pelo gris",
  padre: "Un hombre con bigote y camiseta azul", madre: "Una mujer con el pelo castaño y camiseta roja",
  tio: "Un hombre con barba y camiseta naranja", tia: "Una mujer rubia con gafas",
  hermano: "Un chico con el pelo negro y camiseta verde", hermana: "Una chica con coleta y camiseta amarilla",
  primo: "Un chico rubio con el pelo rizado", prima: "Una chica rubia con el pelo largo",
};
const CLUE = {
  abuelo: "arriba, el hombre mayor", abuela: "arriba, la mujer mayor",
  padre: "en el centro, el hombre unido a Paula", madre: "en el centro, la mujer unida a Paula",
  tio: "en el centro a la derecha, el hombre", tia: "en el centro a la derecha, la mujer",
  hermano: "abajo, el chico al lado de Paula", hermana: "abajo, la chica al lado de Paula",
  primo: "abajo a la derecha, el chico", prima: "abajo a la derecha, la chica",
};
const pic = (x) => img(`familia-${x}`, LOOK[x]);
const clue = (x) => `Árbol de la familia de Paula. Persona marcada: ${CLUE[x]}`;
const who = (x) => img(`familia-${x}-q`, clue(x));
const pair = (a, b, title, words) => group([[a, b], [`### ${title}\n${words}`]]);
const word = (w, o) => btn(w, { color: "blue", ...o });

export default {
  lesson: "d2426d42-b6ab-41c8-a333-ba84ccf56bb0",
  pages: [
    {
      key: "mi-familia",
      title: "Mi familia",
      description: "",
      slide: true,
      vocab: [
        ["la familia", "familia", "the family"],
        ["¿Quién es?", "Cine este?", "Who is it?"],
        ["mi / mis", "meu, mea / mei, mele", "my (one / more than one)"],
        ["yo", "eu", "I"],
      ],
      rows: [
        [
          img("familia-arbol", "El árbol de la familia de Paula: abuelo y abuela; padre, madre, tío y tía; hermano, Paula, hermana, primo y prima"),
          "## Esta es mi familia\n¡Hola! Soy Paula.\n**Mi** madre, **mi** padre…\n**Mis** abuelos, **mis** primos…",
        ],
      ],
    },
    {
      key: "abuelos-padres-hermanos",
      title: "Abuelos, padres y hermanos",
      description: "",
      slide: true,
      vocab: [
        ["el abuelo / la abuela", "bunicul / bunica", "grandfather / grandmother"],
        ["los abuelos", "bunicii", "grandparents"],
        ["el padre / la madre", "tatăl / mama", "father / mother"],
        ["los padres", "părinții", "parents"],
        ["el hermano / la hermana", "fratele / sora", "brother / sister"],
        ["los hermanos", "frații (frați și surori)", "brothers and sisters"],
      ],
      rows: [
        [
          pair(pic("abuelo"), pic("abuela"), "Los abuelos", "el abuel**o** · la abuel**a**"),
          pair(pic("padre"), pic("madre"), "Los padres", "el **padre** · la **madre**"),
          pair(pic("hermano"), pic("hermana"), "Los hermanos", "el herman**o** · la herman**a**"),
        ],
      ],
    },
    {
      key: "tios-primos-hijos",
      title: "Tíos, primos e hijos",
      description: "",
      slide: true,
      vocab: [
        ["el tío / la tía", "unchiul / mătușa", "uncle / aunt"],
        ["los tíos", "unchii (unchiul și mătușa)", "uncles and aunts"],
        ["el primo / la prima", "vărul / verișoara", "cousin (male / female)"],
        ["los primos", "verii (veri și verișoare)", "cousins"],
        ["el hijo / la hija", "fiul / fiica", "son / daughter"],
        ["los hijos", "copiii (fii și fiice)", "children (sons and daughters)"],
      ],
      rows: [
        [
          pair(pic("tio"), pic("tia"), "Los tíos", "el tí**o** · la tí**a**"),
          pair(pic("primo"), pic("prima"), "Los primos", "el prim**o** · la prim**a**"),
          pair(pic("hermano"), img("paula", "Paula, la profesora, sonríe"), "Los hijos", "el hij**o** · la hij**a**"),
        ],
        ["Mi hermano es el **hijo** de mis padres. Yo soy la **hija** de mis padres."],
      ],
    },
    {
      key: "quien-es",
      title: "¿Quién es?",
      description: "Mira el árbol y di la palabra. Después, toca la tarjeta.",
      rows: [
        ["abuela", "padre", "hermano", "tia"],
        ["primo", "madre", "tio", "hermana"],
      ].map((row) => row.map((x) =>
        card({ img: `familia-${x}-q`, alt: clue(x) }, `Es mi ${{ tio: "tío", tia: "tía" }[x] ?? x}.`, { color: "blue" }))),
    },
    {
      key: "persona-palabra",
      title: "Une la persona y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        [who("abuelo"), who("madre"), who("tio")],
        [who("hermana"), who("prima"), who("padre")],
        [word("la prima"), word("el padre"), word("el abuelo")],
        [word("la hermana"), word("el tío"), word("la madre")],
        [
          match({
            pairs: [
              ["familia-abuelo-q", "el abuelo"], ["familia-madre-q", "la madre"], ["familia-tio-q", "el tío"],
              ["familia-hermana-q", "la hermana"], ["familia-prima-q", "la prima"], ["familia-padre-q", "el padre"],
            ],
            explanation: "¡Muy bien! Ya conoces a la familia de Paula.",
          }),
        ],
      ],
    },
    {
      key: "el-la-los",
      title: "¿El, la o los?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [
          group([["### El"], [pic("abuelo")]], { id: "g-el" }),
          group([["### La"], [pic("abuela")]], { id: "g-la" }),
          group([["### Los"], [pic("tio"), pic("tia")]], { id: "g-los" }),
        ],
        [word("madre"), word("primos"), word("hermano")],
        [word("padres"), word("tía"), word("padre")],
        [word("hijo"), word("hija"), word("abuelos")],
        [
          classify({
            prompt: "¿El, la o los?",
            categories: [["g-el", "hermano", "padre", "hijo"], ["g-la", "madre", "tía", "hija"], ["g-los", "primos", "padres", "abuelos"]],
            explanation: "«El» para un hombre, «la» para una mujer y «los» para dos o más personas.",
          }),
        ],
      ],
    },
    {
      key: "uno-y-uno",
      title: "Uno + una = …",
      description: "Arrastra la palabra que falta.",
      rows: [
        [
          group([[pic("abuelo"), pic("abuela")], ["el abuelo + la abuela ="], [box("los ___", { id: "s-abuelos" })]]),
          group([[pic("padre"), pic("madre")], ["el padre + la madre ="], [box("los ___", { id: "s-padres" })]]),
        ],
        [
          group([[pic("tio"), pic("tia")], ["el tío + la tía ="], [box("los ___", { id: "s-tios" })]]),
          group([[pic("primo"), pic("prima")], ["el primo + la prima ="], [box("los ___", { id: "s-primos" })]]),
        ],
        [group([[word("tíos"), word("madres"), word("abuelos")], [word("primos"), word("padres"), word("primas")]])],
        [
          drag({
            items: ["tíos", "madres", "abuelos", "primos", "padres", "primas"],
            targets: [["s-abuelos", "abuelos"], ["s-padres", "padres"], ["s-tios", "tíos"], ["s-primos", "primos"]],
            explanation: "¡Perfecto! Con un hombre y una mujer usamos el masculino: abuelos, padres, tíos, primos.",
          }),
        ],
      ],
    },
    {
      key: "adivina",
      title: "Adivina quién es",
      description: "Mira el árbol y elige la respuesta.",
      rows: [
        [img("familia-arbol", "El árbol de la familia de Paula: abuelo y abuela; padre, madre, tío y tía; hermano, Paula, hermana, primo y prima")],
        ...choice("El padre de mi madre es mi…", ["*abuelo", "tío", "hermano"], "El padre de mi madre es mi abuelo."),
        ...choice("El hermano de mi madre es mi…", ["primo", "*tío", "padre"], "El hermano de mi madre es mi tío."),
        ...choice("La hija de mis tíos es mi…", ["hermana", "abuela", "*prima"], "Los hijos de mis tíos son mis primos. Ella es mi prima."),
        ...choice("La hija de mis padres es mi…", ["*hermana", "madre", "tía"], "Los hijos de mis padres son mis hermanos. Ella es mi hermana."),
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "¿Quién es? Mira el árbol y escribe.",
      rows: [
        ["abuela", "hermano", "tia"],
        ["primo", "madre", "abuelo"],
      ].map((row) => row.map((x) => group([[who(x)], [box("Es mi ___.", { id: `b-${x}` })]]))).concat([
        [
          blanks({
            blanks: [
              ["b-abuela", "abuela"], ["b-hermano", "hermano"], ["b-tia", "tía"],
              ["b-primo", "primo"], ["b-madre", "madre", "mamá"], ["b-abuelo", "abuelo"],
            ],
            explanation: "¡Genial! Recuerda: «tía» lleva tilde en la í.",
          }),
        ],
      ]),
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      vocab: [["viven", "locuiesc (ei, ele)", "they live"]],
      rows: [
        [pic("hermana"), pic("padre"), pic("madre")],
        ["### Paula dice:"],
        [
          findErrors({
            prompt: "Toca las dos palabras que están mal.",
            items: ["Mi", "hermana", "es", "rumano", "Mis", "padre", "viven", "en", "Bucarest"],
            errors: { rumano: "rumana", padre: "padres" },
            explanation: "La hermana es una mujer: es rumana. Y con «mis» hablamos de dos o más personas: mis padres.",
          }),
        ],
        ["Mi", "hermana", "es", "rumano"].map((w) => btn(w, { color: "slate", size: "LARGE" })),
        ["Mis", "padre", "viven", "en", "Bucarest"].map((w) => btn(w, { color: "slate", size: "LARGE" })),
      ],
    },
  ],
};

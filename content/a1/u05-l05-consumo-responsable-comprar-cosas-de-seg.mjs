// A1 · Unidad 5 (De compras juntos) · Lección 5: Consumo responsable: comprar cosas de segunda mano — Comprar menos y dar otra vida a las cosas.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without the word (it is the answer).
const ALT = {
  "mano-bici-nueva": "Una bici roja y perfecta: 200 €", "mano-bici-usada": "Una bici con años y con marcas: 50 €", "mano-rota": "Una camiseta amarilla con un agujero",
  "mano-reparar": "Una camiseta con un trozo de tela azul, una aguja y un hilo", "mano-vender": "Una bici con el precio, 50 €, y una mano con 50 €", "mano-regalar": "Una caja con un corazón; dentro hay un jersey",
  "mano-reciclar": "Tres flechas verdes en círculo", "mano-tirar": "Una camiseta va a la basura", "mano-planeta": "La Tierra, contenta",
  "mano-mercadillo": "Paula y Martin en la calle con cosas usadas: chaqueta 12 €, vestido 8 €, bici 45 €, bolso 10 €, zapatos 15 €", "ropa-jersey": "Un jersey verde",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back, label = "¿Qué es?") => card({ img: name, alt: ALT[name], label }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];
const PERSONA = {
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-el-q": "Paula habla con Chica. La luz está en Martin, lejos", "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
};
const who = (p) => img(`persona-${p}-q`, PERSONA[`persona-${p}-q`]);

export default {
  lesson: "3e8c6c6b-c626-4fbe-86d5-6ebc9c6266e3",
  pages: [
    {
      key: "nuevo-o-usado",
      title: "¿Nuevo o de segunda mano?",
      description: "",
      slide: true,
      vocab: [["nuevo / nueva", "nou / nouă", "new"], ["usado / usada", "folosit / folosită", "used"], ["de segunda mano", "la mâna a doua", "second-hand"], ["la bici", "bicicleta", "the bike"]],
      rows: [
        [
          group([[pic("mano-bici-nueva")], ["### Es nueva\nEsta bici cuesta **200 euros**."]]),
          group([[pic("mano-bici-usada")], ["### Es de segunda mano\nEsta bici es usada. Cuesta **50 euros**."]]),
        ],
      ],
    },
    {
      key: "otra-vida",
      title: "Otra vida para las cosas",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["roto / rota", "rupt / ruptă, stricat(ă)", "torn, broken"], ["reparar", "a repara", "to repair"], ["vender", "a vinde", "to sell"],
        ["regalar", "a dărui, a face cadou", "to give away"], ["reciclar", "a recicla", "to recycle"], ["tirar", "a arunca", "to throw away"], ["la basura", "gunoiul", "the rubbish"],
      ],
      rows: [
        [flip("mano-rota", "La camiseta está rota.", "¿Cómo está?"), flip("mano-reparar", "reparar", "¿Qué hago?"), flip("mano-regalar", "regalar", "¿Qué hago?")],
        [flip("mano-vender", "vender", "¿Qué hago?"), flip("mano-reciclar", "reciclar", "¿Qué hago?"), flip("mano-tirar", "tirar a la basura", "¿Qué hago?")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la frase",
      description: "Haz clic en un dibujo y después en su frase.",
      rows: [
        ["tirar", "vender", "rota"].map((x) => pic(`mano-${x}`)),
        ["reciclar", "regalar", "reparar"].map((x) => pic(`mano-${x}`)),
        ["Reparo la camiseta.", "Tiro la camiseta.", "Vendo la bici."].map((w) => word(w)),
        ["Regalo el jersey.", "La camiseta está rota.", "Reciclo."].map((w) => word(w)),
        [
          match({
            pairs: [
              ["mano-tirar", "Tiro la camiseta."], ["mano-vender", "Vendo la bici."], ["mano-rota", "La camiseta está rota."],
              ["mano-reciclar", "Reciclo."], ["mano-regalar", "Regalo el jersey."], ["mano-reparar", "Reparo la camiseta."],
            ],
            explanation: "¡Muy bien! Vender: 50 euros. Regalar: 0 euros y un corazón.",
          }),
        ],
      ],
    },
    {
      key: "el-planeta",
      title: "¡El planeta está contento!",
      description: "",
      vocab: [["el planeta", "planeta", "the planet"], ["bueno para", "bun pentru", "good for"], ["malo para", "rău pentru", "bad for"], ["el consumo responsable", "consumul responsabil", "responsible consumption"], ["mucho", "mult", "a lot"]],
      rows: [
        [
          pic("mano-planeta"),
          group([["### Es bueno para el planeta\nReparar, regalar, vender y reciclar."], ["### Es malo para el planeta\nComprar mucho y tirar mucho."]]),
        ],
      ],
    },
    {
      key: "bueno-o-malo",
      title: "¿Bueno o malo para el planeta?",
      description: "Arrastra cada frase a su grupo.",
      rows: [
        [group([["### Bueno para el planeta"]], { id: "g-bueno" }), group([["### Malo para el planeta"]], { id: "g-malo" })],
        ["Reparo la silla.", "Tiro el móvil a la basura.", "Reciclo el papel."].map((w) => word(w)),
        ["Compro veinte camisetas.", "Regalo la ropa pequeña.", "Compro libros de segunda mano."].map((w) => word(w)),
        ["Tiro la ropa a la basura."].map((w) => word(w)),
        [
          classify({
            categories: [
              ["g-bueno", "Reparo la silla.", "Reciclo el papel.", "Regalo la ropa pequeña.", "Compro libros de segunda mano."],
              ["g-malo", "Tiro el móvil a la basura.", "Compro veinte camisetas.", "Tiro la ropa a la basura."],
            ],
            explanation: "¡Genial! Reparar, reciclar y regalar: ¡otra vida para las cosas!",
          }),
        ],
      ],
      vocab: [["el papel", "hârtia", "the paper"], ["la silla", "scaunul", "the chair"], ["pequeño / pequeña", "mic / mică", "small"]],
    },
    {
      key: "que-haces",
      title: "¿Qué haces?",
      description: "Lee y elige lo bueno para el planeta.",
      rows: [
        ...askRow([
          ["q1", [[pic("mano-rota")], ["La camiseta está rota."]], ["Reparo la camiseta.", "Tiro la camiseta."], [1, 0], "¡Muy bien! Reparas la camiseta y no compras otra."],
          ["q2", [[pic("ropa-jersey")], ["El jersey es pequeño para Martin."]], ["Regala el jersey.", "Tira el jersey."], [0, 1], "¡Sí! El jersey está bien: es perfecto para otra persona."],
          ["q3", [[pic("mano-bici-usada")], ["Paula no monta en bici."]], ["Vende la bici.", "Tira la bici."], [1, 0], "¡Claro! La bici está bien y cuesta 50 euros."],
        ]),
      ],
      vocab: [["montar en bici", "a merge cu bicicleta", "to ride a bike"], ["otro / otra", "alt / altă", "another"]],
    },
    {
      key: "el-dibujo",
      title: "¿Qué dibujo es?",
      description: "Lee la frase y toca el dibujo.",
      rows: [
        [question({ prompt: "Es de segunda mano.", answers: ["mano-bici-nueva", "mano-bici-usada"], correct: "mano-bici-usada", explanation: "Es usada y cuesta 50 euros." })],
        [pic("mano-bici-nueva"), pic("mano-bici-usada")],
        [question({ prompt: "Regalamos la ropa.", answers: ["mano-regalar", "mano-tirar"], correct: "mano-regalar", explanation: "La caja tiene un corazón: es para otra persona." })],
        [pic("mano-regalar"), pic("mano-tirar")],
        [question({ prompt: "Reparas la camiseta.", answers: ["mano-rota", "mano-reparar"], correct: "mano-reparar", explanation: "La camiseta ya no está rota. ¡Qué bien!" })],
        [pic("mano-rota"), pic("mano-reparar")],
      ],
    },
    {
      key: "el-rastro",
      title: "El Rastro, en Madrid",
      description: "Mira los precios y escribe el número.",
      vocab: [["el mercadillo", "târgul de vechituri", "the flea market"], ["la calle", "strada", "the street"], ["los domingos", "duminica", "on Sundays"], ["famoso / famosa", "faimos / faimoasă", "famous"], ["el bolso", "geanta", "the handbag"]],
      rows: [
        [
          pic("mano-mercadillo"),
          "### El Rastro\nEs un **mercadillo** famoso de Madrid.\nEstá en la calle, los domingos por la mañana.\nHay ropa, libros y muebles de segunda mano.",
        ],
        [box("La chaqueta cuesta ___ euros."), box("El vestido cuesta ___ euros.")],
        [box("El bolso cuesta ___ euros."), box("Los zapatos cuestan ___ euros.")],
        [
          blanks({
            blanks: [
              ["La chaqueta cuesta ___ euros.", "12", "doce"], ["El vestido cuesta ___ euros.", "8", "ocho"],
              ["El bolso cuesta ___ euros.", "10", "diez"], ["Los zapatos cuestan ___ euros.", "15", "quince"],
            ],
            explanation: "¡Muy bien! En el Rastro, el vestido cuesta solo 8 euros.",
          }),
        ],
      ],
    },
    {
      key: "la-palabra-que-falta",
      title: "La palabra que falta",
      description: "Mira la luz amarilla y arrastra el verbo.",
      rows: [
        [["yo", "Yo ___ la silla rota."], ["tu", "Tú ___ la ropa pequeña."], ["el", "Martin ___ la bici: 50 euros."]].map(([p, t]) => group([[who(p)], [box(t, { id: `v-${p}` })]])),
        [["nosotros", "Nosotros ___ el papel."], ["ellos", "Ellos ___ en el Rastro."]].map(([p, t]) => group([[who(p)], [box(t, { id: `v-${p}` })]])),
        [group([["reciclamos", "vende", "reparo", "compran", "regalas"].map((w) => word(w))])],
        [
          drag({
            items: ["reciclamos", "vende", "reparo", "compran", "regalas"],
            targets: [["v-yo", "reparo"], ["v-tu", "regalas"], ["v-el", "vende"], ["v-nosotros", "reciclamos"], ["v-ellos", "compran"]],
            explanation: "¡Perfecto! «Vender» es como «comer»: él come, él vende.",
          }),
        ],
      ],
    },
    {
      key: "martin-vende",
      title: "Martin vende su bici",
      description: "Ordena la conversación.",
      vocab: [["caro / cara", "scump / scumpă", "expensive"], ["vale", "bine, de acord", "OK"], ["De nada", "Cu plăcere", "You're welcome"]],
      rows: [
        [pic("mano-bici-usada")],
        ["— Vale. Cuesta 50 euros."].map(slate),
        ["— Hola, Martin. ¿Vendes esta bici?"].map(slate),
        ["— ¡De nada! ¡Adiós!"].map(slate),
        ["— ¿80 euros? ¡Es muy cara!"].map(slate),
        ["— Sí, vendo la bici. Cuesta 80 euros."].map(slate),
        ["— ¿50 euros? ¡Perfecto! ¡Gracias!"].map(slate),
        [
          sort({
            items: ["— Hola, Martin. ¿Vendes esta bici?", "— Sí, vendo la bici. Cuesta 80 euros.", "— ¿80 euros? ¡Es muy cara!", "— Vale. Cuesta 50 euros.", "— ¿50 euros? ¡Perfecto! ¡Gracias!", "— ¡De nada! ¡Adiós!"],
            explanation: "¡Muy bien! Primero 80 euros, después 50.",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe el verbo",
      description: "Mira el dibujo y escribe: yo…",
      rows: [
        ...[[["reparar", "Yo ___ la camiseta. (reparar)"], ["vender", "Yo ___ la bici. (vender)"]], [["regalar", "Yo ___ el jersey. (regalar)"], ["tirar", "Yo no ___ la camiseta. (tirar)"]]].map((row) =>
          row.map(([x, t]) => group([[pic(`mano-${x}`)], [box(t, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [["w-reparar", "reparo", "yo reparo"], ["w-vender", "vendo", "yo vendo"], ["w-regalar", "regalo", "yo regalo"], ["w-tirar", "tiro", "yo no tiro"]],
            explanation: "¡Genial! Con «yo», el verbo termina en -o. ¿Y tú? ¿Compras cosas de segunda mano?",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Lee las frases.",
      rows: [
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Yo reparo la silla", "Martin vendo su bici", "El libro es de segunda mano", "Yo tirar la camiseta", "La silla está roto", "Regalamos la ropa pequeña"],
            errors: { "Martin vendo su bici": "Martin vende su bici", "Yo tirar la camiseta": "Yo tiro la camiseta", "La silla está roto": "La silla está rota" },
            explanation: "Martin vende, yo tiro y la silla está rota.",
          }),
        ],
        ["Yo reparo la silla", "Martin vendo su bici"].map(slate),
        ["El libro es de segunda mano", "Yo tirar la camiseta"].map(slate),
        ["La silla está roto", "Regalamos la ropa pequeña"].map(slate),
      ],
    },
  ],
};

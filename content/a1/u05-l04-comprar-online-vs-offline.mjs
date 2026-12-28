// A1 · Unidad 5 (De compras juntos) · Lección 4: Comprar online vs. offline — Comprar en internet o en la tienda.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without the word (it is the answer).
const ALT = {
  "compra-online": "Paula está en casa con el ordenador, por la noche. Chica está en la mesa", "compra-tienda": "Martin está con mucha ropa y una bolsa roja",
  "compra-carrito": "Una cosa con ruedas; dentro hay ropa", "compra-paquete": "Una caja marrón cerrada", "compra-tarjeta": "Una cosa azul de plástico para pagar", "compra-efectivo": "Billetes y monedas",
  "compra-bolsa": "Una cosa roja para llevar las compras", "compra-probador": "Un espejo y un vestido entre dos cortinas", "compra-cola": "Cuatro personas esperan para pagar; Martin está cansado",
  "compra-movil": "Un teléfono con un vestido en la pantalla", "compra-envio": "Una furgoneta amarilla con una caja", "compra-pedido": "Una pantalla: vestido 40 €, gorra 15 €, furgoneta 5 €",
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
  lesson: "d0cc894b-76a2-4c80-bfb7-60e16840030e",
  pages: [
    {
      key: "dos-formas",
      title: "¿Online o en la tienda?",
      description: "",
      slide: true,
      vocab: [["comprar", "a cumpăra", "to buy"], ["online / en internet", "online / pe internet", "online"], ["offline = en la tienda", "offline = în magazin", "offline = in the shop"], ["la tienda", "magazinul", "the shop"], ["la bolsa", "punga, sacoșa", "the bag"]],
      rows: [
        [
          group([[pic("compra-online")], ["### Paula compra online\nEstá en casa. Compra **en internet**."]]),
          group([[pic("compra-tienda")], ["### Martin compra offline\nNo está en casa. Compra **en la tienda**."]]),
        ],
      ],
    },
    {
      key: "palabras",
      title: "Palabras para comprar",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["el carrito", "coșul de cumpărături", "the shopping cart"], ["la bolsa", "punga, sacoșa", "the bag"], ["la tarjeta", "cardul", "the card"], ["el dinero en efectivo", "banii numerar", "cash"],
        ["el paquete", "coletul", "the parcel"], ["el envío", "livrarea", "the delivery"], ["el probador", "cabina de probă", "the fitting room"], ["la cola", "coada, rândul", "the queue"],
      ],
      rows: [
        [flip("compra-carrito", "el carrito"), flip("compra-bolsa", "la bolsa"), flip("compra-tarjeta", "la tarjeta"), flip("compra-efectivo", "el dinero en efectivo")],
        [flip("compra-paquete", "el paquete"), flip("compra-envio", "el envío"), flip("compra-probador", "el probador"), flip("compra-cola", "la cola")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["tarjeta", "cola", "paquete", "carrito"].map((x) => pic(`compra-${x}`)),
        ["probador", "bolsa", "envio", "efectivo"].map((x) => pic(`compra-${x}`)),
        ["el paquete", "el dinero en efectivo", "la cola", "el probador"].map((w) => word(w)),
        ["la bolsa", "el carrito", "el envío", "la tarjeta"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["compra-tarjeta", "la tarjeta"], ["compra-cola", "la cola"], ["compra-paquete", "el paquete"], ["compra-carrito", "el carrito"],
              ["compra-probador", "el probador"], ["compra-bolsa", "la bolsa"], ["compra-envio", "el envío"], ["compra-efectivo", "el dinero en efectivo"],
            ],
            explanation: "¡Muy bien! El paquete llega a casa con el envío.",
          }),
        ],
      ],
    },
    {
      key: "online-o-tienda",
      title: "¿Internet o tienda?",
      description: "Arrastra cada dibujo a su grupo.",
      rows: [
        [group([["### Online"], [pic("compra-online")]], { id: "g-online" }), group([["### En la tienda"], [pic("compra-tienda")]], { id: "g-tienda" })],
        ["probador", "movil", "cola"].map((x) => pic(`compra-${x}`)),
        ["envio", "efectivo", "paquete"].map((x) => pic(`compra-${x}`)),
        [
          classify({
            categories: [["g-online", "compra-movil", "compra-envio", "compra-paquete"], ["g-tienda", "compra-probador", "compra-cola", "compra-efectivo"]],
            explanation: "¡Genial! Online: el móvil, el envío y el paquete. En la tienda: el probador, la cola y el dinero en efectivo.",
          }),
        ],
      ],
      vocab: [["el móvil", "telefonul mobil", "the mobile phone"]],
    },
    {
      key: "verbos",
      title: "Comprar, pagar, buscar",
      description: "Mira la luz amarilla y arrastra el verbo.",
      vocab: [["comprar", "a cumpăra", "to buy"], ["pagar", "a plăti", "to pay"], ["buscar", "a căuta", "to look for"], ["con tarjeta", "cu cardul", "by card"], ["en efectivo", "în numerar", "in cash"]],
      rows: [
        [["yo", "Yo ___ con el móvil."], ["tu", "Tú ___ con tarjeta."], ["ella", "Paula ___ el vestido."]].map(([p, t]) => group([[who(p)], [box(t, { id: `v-${p}` })]])),
        [["nosotros", "Nosotros ___ en la tienda."], ["ellos", "Ellos ___ en efectivo."]].map(([p, t]) => group([[who(p)], [box(t, { id: `v-${p}` })]])),
        [group([["pagan", "compro", "busca", "compramos", "pagas"].map((w) => word(w))])],
        [
          drag({
            items: ["pagan", "compro", "busca", "compramos", "pagas"],
            targets: [["v-yo", "compro"], ["v-tu", "pagas"], ["v-ella", "busca"], ["v-nosotros", "compramos"], ["v-ellos", "pagan"]],
            explanation: "¡Muy bien! Comprar, pagar y buscar son como «hablar»: yo compro, tú pagas, ella busca.",
          }),
        ],
      ],
    },
    {
      key: "paula-compra",
      title: "Paula compra online",
      description: "Ordena las frases.",
      vocab: [["llega", "ajunge, sosește", "it arrives"], ["primero", "mai întâi", "first"]],
      rows: [
        [pic("compra-online")],
        ["Pago con tarjeta."].map(slate),
        ["Abro el paquete. ¡Qué vestido!"].map(slate),
        ["Primero, busco el vestido."].map(slate),
        ["El paquete llega a casa."].map(slate),
        ["Pongo el vestido en el carrito."].map(slate),
        [
          sort({
            items: ["Primero, busco el vestido.", "Pongo el vestido en el carrito.", "Pago con tarjeta.", "El paquete llega a casa.", "Abro el paquete. ¡Qué vestido!"],
            explanation: "¡Perfecto! Busco, pongo, pago… ¡y el paquete llega!",
          }),
        ],
      ],
    },
    {
      key: "que-te-gusta",
      title: "¿Por qué te gusta?",
      description: "",
      slide: true,
      vocab: [["¿Por qué?", "De ce?", "Why?"], ["por la noche", "seara, noaptea", "at night"], ["hoy", "azi", "today"], ["la dependienta", "vânzătoarea", "the shop assistant"]],
      rows: [
        [
          group([[pic("compra-online")], ["### Me gusta comprar online\n- Compro por la noche.\n- No hay cola.\n- El paquete llega a casa."]]),
          group([[pic("compra-tienda")], ["### Me gusta comprar en la tienda\n- Hay probador.\n- Hablo con la dependienta.\n- Tengo la ropa hoy."]]),
        ],
      ],
    },
    {
      key: "paula-o-martin",
      title: "¿Paula o Martin?",
      description: "Paula compra online; Martin, en la tienda. ¿Quién habla?",
      rows: [
        [group([[img("paula", "Paula")], ["### Paula: online"]], { id: "g-paula" }), group([[img("martin", "Martin")], ["### Martin: en la tienda"]], { id: "g-martin" })],
        ["Hay probador.", "Compro a las once de la noche.", "No hay cola."].map((w) => word(w)),
        ["El paquete llega mañana.", "Hablo con la dependienta.", "Pago y tengo la ropa hoy."].map((w) => word(w)),
        [
          classify({
            categories: [["g-paula", "Compro a las once de la noche.", "No hay cola.", "El paquete llega mañana."], ["g-martin", "Hay probador.", "Hablo con la dependienta.", "Pago y tengo la ropa hoy."]],
            explanation: "¡Muy bien! En internet no hay cola; en la tienda hay probador.",
          }),
        ],
      ],
      vocab: [["mañana", "mâine", "tomorrow"]],
    },
    {
      key: "mira-y-elige",
      title: "Mira y elige",
      description: "Mira el dibujo y elige.",
      rows: [
        ...askRow([
          ["q1", [[pic("compra-cola")], ["¿Dónde está Martin?"]], ["en la cola", "en el probador", "en casa"], [1, 0, 2], "Hay cuatro personas: Martin está en la cola."],
          ["q2", [[pic("compra-tarjeta")], ["¿Cómo pagas?"]], ["con tarjeta", "en efectivo", "con el paquete"], [1, 2, 0], "Es de plástico: pagas con tarjeta."],
        ]),
        ...askRow([
          ["q3", [[pic("compra-probador")], ["¿Dónde está el vestido?"]], ["en el probador", "en el carrito", "en la bolsa"], [2, 1, 0], "Hay un espejo: es el probador."],
          ["q4", [[pic("compra-movil")], ["¿Cómo compras?"]], ["con el móvil", "en la tienda", "con el ordenador"], [0, 2, 1], "Es un teléfono: compras con el móvil."],
        ]),
      ],
      vocab: [["el ordenador", "calculatorul", "the computer"]],
    },
    {
      key: "el-carrito-de-paula",
      title: "El carrito de Paula",
      description: "Mira los precios y escribe el número.",
      vocab: [["el precio", "prețul", "the price"], ["el envío", "livrarea", "the delivery"], ["en total", "în total", "in total"]],
      rows: [
        [
          pic("compra-pedido"),
          group([[box("El vestido cuesta ___ euros.")], [box("La gorra cuesta ___ euros.")], [box("El envío cuesta ___ euros.")], [box("En total: ___ euros.")]]),
        ],
        [
          blanks({
            blanks: [
              ["El vestido cuesta ___ euros.", "40", "cuarenta"], ["La gorra cuesta ___ euros.", "15", "quince"],
              ["El envío cuesta ___ euros.", "5", "cinco"], ["En total: ___ euros.", "60", "sesenta"],
            ],
            explanation: "¡Genial! 40 + 15 + 5 = 60 euros.",
          }),
        ],
      ],
    },
    {
      key: "pregunta-respuesta",
      title: "Pregunta y respuesta",
      description: "Une la pregunta y la respuesta.",
      rows: [
        ["¿Cómo pagas?", "¿Cuándo llega el paquete?"].map((w) => btn(w, { color: "amber" })),
        ["¿Dónde compras?", "¿Cuánto cuesta el envío?"].map((w) => btn(w, { color: "amber" })),
        ["En internet.", "Cinco euros.", "Con tarjeta.", "Mañana."].map((w) => word(w)),
        [
          match({
            pairs: [["¿Cómo pagas?", "Con tarjeta."], ["¿Cuándo llega el paquete?", "Mañana."], ["¿Dónde compras?", "En internet."], ["¿Cuánto cuesta el envío?", "Cinco euros."]],
            explanation: "¡Muy bien! ¿Cómo? Con tarjeta. ¿Cuándo? Mañana. ¿Dónde? En internet.",
          }),
        ],
      ],
      vocab: [["¿Cuándo?", "Când?", "When?"], ["¿Cómo?", "Cum?", "How?"], ["¿Dónde?", "Unde?", "Where?"]],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe.",
      rows: [
        ...[[["carrito", "el ___"], ["tarjeta", "la ___"], ["paquete", "el ___"]], [["bolsa", "la ___"], ["probador", "el ___"], ["cola", "la ___"]]].map((row) =>
          row.map(([x, t]) => group([[pic(`compra-${x}`)], [box(t, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-carrito", "carrito", "el carrito"], ["w-tarjeta", "tarjeta", "la tarjeta"], ["w-paquete", "paquete", "el paquete"],
              ["w-bolsa", "bolsa", "la bolsa"], ["w-probador", "probador", "el probador"], ["w-cola", "cola", "la cola"],
            ],
            explanation: "¡Perfecto! ¿Y tú? ¿Compras online o en la tienda?",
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
            items: ["Yo pago con tarjeta", "Paula compramos online", "Hay cola en la tienda", "Yo pono el libro en el carrito", "La probador está allí", "El paquete llega a casa"],
            errors: { "Paula compramos online": "Paula compra online", "Yo pono el libro en el carrito": "Yo pongo el libro en el carrito", "La probador está allí": "El probador está allí" },
            explanation: "Paula compra, yo pongo y el probador.",
          }),
        ],
        ["Yo pago con tarjeta", "Paula compramos online"].map(slate),
        ["Hay cola en la tienda", "Yo pono el libro en el carrito"].map(slate),
        ["La probador está allí", "El paquete llega a casa"].map(slate),
      ],
    },
  ],
};

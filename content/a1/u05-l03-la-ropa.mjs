// A1 · Unidad 5 (De compras juntos) · Lección 3: La ropa — Camiseta, pantalones, zapatos: ¿qué llevas hoy?
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without the name of the garment (it is the answer).
const ALT = {
  "ropa-camiseta": "Ropa amarilla, corta, para el verano", "ropa-camisa": "Ropa azul con botones", "ropa-jersey": "Ropa verde de lana", "ropa-pantalones": "Ropa azul para las piernas",
  "ropa-falda": "Ropa rosa, de la cintura a las rodillas", "ropa-vestido": "Ropa roja con puntos blancos, de una pieza", "ropa-abrigo": "Ropa marrón, larga, para el invierno", "ropa-chaqueta": "Ropa roja, abierta y corta",
  "ropa-bufanda": "Ropa roja con rayas blancas para el cuello", "ropa-zapatos": "Dos cosas marrones para los pies", "ropa-zapatillas": "Dos cosas blancas y azules para hacer deporte", "ropa-calcetines": "Dos cosas de color violeta para los pies",
  "ropa-gorra": "Una cosa azul para la cabeza", "ropa-gafas-de-sol": "Una cosa roja y negra para los ojos", "ropa-banador": "Ropa para nadar",
  "lleva-camisa-falda": "Paula con ropa azul y rosa", "lleva-jersey-pantalones": "Martin con ropa verde y azul", "lleva-vestido": "Paula con ropa roja con puntos blancos", "lleva-chaqueta-pantalones": "Paula con ropa roja y azul",
  "lleva-abrigo-bufanda": "Martin con ropa de invierno", "lleva-camiseta-gorra": "Martin con ropa de verano", "chica-bufanda": "Chica con una cosa roja en el cuello",
  "tiempo-frio": "Paula y Martin en la montaña, con nieve", "tiempo-calor": "Paula y Martin en la playa, con sol",
  "maleta-ropa": "Una maleta abierta con la ropa de Paula", "tienda-precios": "Seis cosas en una tienda: 30 €, 60 €, 25 €, 45 €, 5 € y 35 €", "tienda-ropa": "Paula y una mujer en una tienda de ropa",
  "persona-yo-q": "Paula habla. La luz está en Paula", "persona-tu-q": "Paula habla con Martin. La luz está en Martin", "persona-ella-q": "Martin habla con Chica. La luz está en Paula, lejos",
  "persona-nosotros-q": "Paula habla. La luz está en Paula y Martin", "persona-vosotros-q": "Paula habla con Martin y una amiga. La luz está en los dos", "persona-ellos-q": "Paula habla con Chica. La luz está en Martin y una amiga, lejos",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (x, back) => card({ img: `ropa-${x}`, alt: ALT[`ropa-${x}`], label: "¿Qué es?" }, back, { color: "blue" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "dec3823c-c7ad-4ab8-af66-2eed58003fbd",
  pages: [
    {
      key: "que-llevas",
      title: "¿Qué llevas hoy?",
      description: "",
      slide: true,
      vocab: [
        ["la ropa", "hainele, îmbrăcămintea", "clothes"], ["llevar", "a purta", "to wear"], ["¿Qué llevas?", "Cu ce ești îmbrăcat(ă)?", "What are you wearing?"],
        ["la camisa", "cămașa", "the shirt"], ["la falda", "fusta", "the skirt"], ["el jersey", "puloverul", "the jumper"], ["los pantalones", "pantalonii", "the trousers"], ["la bufanda", "fularul", "the scarf"],
      ],
      rows: [
        [
          group([[pic("lleva-camisa-falda")], ["### Paula\n**Llevo** camisa y falda."]]),
          group([[pic("lleva-jersey-pantalones")], ["### Martin\n**Llevo** jersey y pantalones."]]),
          group([[pic("chica-bufanda")], ["### ¿Y Chica?\nChica **lleva** bufanda."]]),
        ],
      ],
    },
    {
      key: "la-ropa",
      title: "La ropa",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["la camiseta", "tricoul", "the T-shirt"], ["la camisa", "cămașa", "the shirt"], ["el jersey", "puloverul", "the jumper"],
        ["los pantalones", "pantalonii", "the trousers"], ["la falda", "fusta", "the skirt"], ["el vestido", "rochia", "the dress"],
      ],
      rows: [
        [flip("camiseta", "la camiseta"), flip("camisa", "la camisa"), flip("jersey", "el jersey")],
        [flip("pantalones", "los pantalones"), flip("falda", "la falda"), flip("vestido", "el vestido")],
      ],
    },
    {
      key: "mas-ropa",
      title: "Más ropa",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["el abrigo", "paltonul", "the coat"], ["la chaqueta", "jacheta, geaca", "the jacket"], ["la bufanda", "fularul", "the scarf"],
        ["los zapatos", "pantofii", "the shoes"], ["las zapatillas", "adidașii", "the trainers"], ["los calcetines", "șosetele", "the socks"],
        ["la gorra", "șapca", "the cap"], ["las gafas de sol", "ochelarii de soare", "the sunglasses"], ["el bañador", "costumul de baie", "the swimsuit"],
      ],
      rows: [
        [flip("abrigo", "el abrigo"), flip("chaqueta", "la chaqueta"), flip("bufanda", "la bufanda")],
        [flip("zapatos", "los zapatos"), flip("zapatillas", "las zapatillas"), flip("calcetines", "los calcetines")],
        [flip("gorra", "la gorra"), flip("gafas-de-sol", "las gafas de sol"), flip("banador", "el bañador")],
      ],
    },
    {
      key: "une",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["camisa", "zapatillas", "abrigo", "falda"].map((x) => pic(`ropa-${x}`)),
        ["calcetines", "camiseta", "gorra", "vestido"].map((x) => pic(`ropa-${x}`)),
        ["la camiseta", "el vestido", "la camisa", "los calcetines"].map((w) => word(w)),
        ["la falda", "las zapatillas", "la gorra", "el abrigo"].map((w) => word(w)),
        [
          match({
            pairs: [
              ["ropa-camisa", "la camisa"], ["ropa-zapatillas", "las zapatillas"], ["ropa-abrigo", "el abrigo"], ["ropa-falda", "la falda"],
              ["ropa-calcetines", "los calcetines"], ["ropa-camiseta", "la camiseta"], ["ropa-gorra", "la gorra"], ["ropa-vestido", "el vestido"],
            ],
            explanation: "¡Muy bien! La camisa tiene botones; la camiseta, no.",
          }),
        ],
      ],
      vocab: [["el botón / los botones", "nasturele / nasturii", "the button / the buttons"]],
    },
    {
      key: "el-la-los-las",
      title: "¿El, la, los o las?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        ["el", "la", "los", "las"].map((a) => group([[`### ${a}`]], { id: `g-${a}` })),
        ["zapatos", "camiseta", "gafas de sol", "jersey", "chaqueta"].map((w) => word(w)),
        ["vestido", "zapatillas", "bufanda", "pantalones", "abrigo"].map((w) => word(w)),
        [
          classify({
            categories: [["g-el", "jersey", "vestido", "abrigo"], ["g-la", "camiseta", "chaqueta", "bufanda"], ["g-los", "zapatos", "pantalones"], ["g-las", "gafas de sol", "zapatillas"]],
            explanation: "¡Genial! El vestido, la bufanda, los zapatos, las zapatillas.",
          }),
        ],
      ],
    },
    {
      key: "frio-o-calor",
      title: "Hace frío, hace calor",
      description: "",
      slide: true,
      vocab: [["Hace frío", "E frig", "It's cold"], ["Hace calor", "E cald", "It's hot"], ["la montaña", "muntele", "the mountain"]],
      rows: [
        [
          group([[pic("tiempo-frio")], ["### Hace frío\nEn la montaña, llevamos **abrigo** y **bufanda**."]]),
          group([[pic("tiempo-calor")], ["### Hace calor\nEn la playa, llevamos **gafas de sol**."]]),
        ],
      ],
    },
    {
      key: "que-llevas-de-viaje",
      title: "¿Montaña o playa?",
      description: "¿Qué llevas? Arrastra cada dibujo a su grupo.",
      rows: [
        [group([["### Hace frío"], [img("tiempo-frio", ALT["tiempo-frio"])]], { id: "g-frio" }), group([["### Hace calor"], [img("tiempo-calor", ALT["tiempo-calor"])]], { id: "g-calor" })],
        ["gafas-de-sol", "abrigo", "banador", "jersey"].map((x) => pic(`ropa-${x}`)),
        ["bufanda", "gorra", "chaqueta", "camiseta"].map((x) => pic(`ropa-${x}`)),
        [
          classify({
            categories: [["g-frio", "ropa-abrigo", "ropa-jersey", "ropa-bufanda", "ropa-chaqueta"], ["g-calor", "ropa-gafas-de-sol", "ropa-banador", "ropa-gorra", "ropa-camiseta"]],
            explanation: "¡Perfecto! Hace frío: abrigo, jersey, bufanda y chaqueta. Hace calor: bañador, camiseta, gorra y gafas de sol.",
          }),
        ],
      ],
    },
    {
      key: "mira-y-elige",
      title: "¿Qué lleva?",
      description: "Mira el dibujo y elige.",
      rows: [
        ...askRow([
          ["q1", [[pic("lleva-abrigo-bufanda")], ["Martin lleva…"]], ["abrigo y bufanda", "chaqueta y gorra", "jersey y bufanda"], [1, 0, 2], "Hace frío: Martin lleva abrigo y bufanda."],
          ["q2", [[pic("lleva-vestido")], ["Paula lleva…"]], ["vestido y zapatos", "falda y zapatos", "vestido y zapatillas"], [2, 1, 0], "Es de una pieza: es el vestido. Y lleva zapatos."],
        ]),
        ...askRow([
          ["q3", [[pic("lleva-camiseta-gorra")], ["Martin lleva…"]], ["camiseta y gorra", "camisa y gorra", "camiseta y bufanda"], [1, 2, 0], "Sin botones: es la camiseta. ¡Y lleva gorra!"],
          ["q4", [[pic("lleva-chaqueta-pantalones")], ["Paula lleva…"]], ["chaqueta y pantalones", "chaqueta y falda", "abrigo y pantalones"], [0, 2, 1], "La chaqueta es corta; el abrigo es largo."],
        ]),
      ],
      vocab: [["de una pieza", "dintr-o singură bucată", "one-piece"], ["corto / corta", "scurt / scurtă", "short"], ["largo / larga", "lung / lungă", "long"]],
    },
    {
      key: "el-verbo-llevar",
      title: "El verbo llevar",
      description: "Mira la luz amarilla y arrastra el verbo.",
      vocab: [["llevo", "port", "I wear"], ["llevas", "porți", "you wear"], ["lleva", "poartă", "he / she wears"], ["llevamos", "purtăm", "we wear"], ["lleváis", "purtați", "you (all) wear"], ["llevan", "poartă (ei / ele)", "they wear"]],
      rows: [
        ...[
          [["yo", "Yo ___ falda."], ["tu", "Tú ___ jersey."], ["ella", "Ella ___ camisa."]],
          [["nosotros", "Nosotros ___ pantalones."], ["vosotros", "Vosotros ___ calcetines."], ["ellos", "Ellos ___ zapatillas."]],
        ].map((row) => row.map(([p, t]) => group([[pic(`persona-${p}-q`)], [box(t, { id: `v-${p}` })]]))),
        [group([["llevan", "llevo", "lleváis"].map((w) => word(w)), ["lleva", "llevamos", "llevas"].map((w) => word(w))])],
        [
          drag({
            items: ["llevan", "llevo", "lleváis", "lleva", "llevamos", "llevas"],
            targets: [["v-yo", "llevo"], ["v-tu", "llevas"], ["v-ella", "lleva"], ["v-nosotros", "llevamos"], ["v-vosotros", "lleváis"], ["v-ellos", "llevan"]],
            explanation: "¡Muy bien! «Llevar» es como «hablar»: hablo, llevo; hablas, llevas…",
          }),
        ],
      ],
    },
    {
      key: "la-maleta-de-paula",
      title: "La maleta de Paula",
      description: "Paula va de viaje. Mira su maleta y elige.",
      rows: [
        [pic("maleta-ropa")],
        ...askRow([
          ["m1", [["### ¿Cuántas camisetas hay?"]], ["Hay tres.", "Hay dos.", "Hay cinco."], [1, 2, 0], "Una, dos, tres: hay tres camisetas."],
          ["m2", [["### ¿Qué **no** está en la maleta?"]], ["el abrigo", "el vestido", "la gorra"], [2, 0, 1], "El vestido y la gorra están en la maleta. El abrigo, no."],
        ]),
        ...askRow([
          ["m3", [["### ¿Qué zapatos lleva?"]], ["las zapatillas", "los zapatos marrones"], [1, 0], "Son para hacer deporte y pasear: las zapatillas."],
          ["m4", [["### ¿Adónde va Paula?"]], ["a la playa", "a la montaña con nieve"], [1, 0], "Lleva bañador, gorra y gafas de sol: ¡va a la playa!"],
        ]),
      ],
      vocab: [["la maleta", "valiza", "the suitcase"], ["¿Adónde va?", "Unde merge?", "Where is she going?"], ["la nieve", "zăpada", "the snow"], ["marrón / marrones", "maro", "brown"]],
    },
    {
      key: "cuanto-cuesta",
      title: "¿Cuánto cuesta? ¿Cuánto cuestan?",
      description: "Mira los precios y escribe el número.",
      vocab: [["la tienda", "magazinul", "the shop"], ["¿Cuánto cuesta?", "Cât costă? (un lucru)", "How much is it?"], ["¿Cuánto cuestan?", "Cât costă? (mai multe)", "How much are they?"]],
      rows: [
        [
          pic("tienda-precios"),
          group([["### Uno → cuesta\n¿Cuánto **cuesta** la camisa?\nCuesta 25 euros."], ["### Más de uno → cuestan\n¿Cuánto **cuestan** los pantalones?\nCuestan 35 euros."]]),
        ],
        [box("La falda cuesta ___ euros."), box("Los zapatos cuestan ___ euros.")],
        [box("La chaqueta cuesta ___ euros."), box("Los calcetines cuestan ___ euros.")],
        [
          blanks({
            blanks: [
              ["La falda cuesta ___ euros.", "30", "treinta"], ["Los zapatos cuestan ___ euros.", "45", "cuarenta y cinco"],
              ["La chaqueta cuesta ___ euros.", "60", "sesenta"], ["Los calcetines cuestan ___ euros.", "5", "cinco"],
            ],
            explanation: "¡Genial! La falda cuesta; los zapatos cuestan. Es como «gusta» y «gustan».",
          }),
        ],
      ],
    },
    {
      key: "en-la-tienda",
      title: "En la tienda",
      description: "Ordena la conversación.",
      rows: [
        [pic("tienda-ropa")],
        ["— Cuestan 45 euros."].map(slate),
        ["— Hola. ¿Cuánto cuesta esta chaqueta?"].map(slate),
        ["— ¡Gracias! ¡Adiós!"].map(slate),
        ["— Cuesta 60 euros."].map(slate),
        ["— ¡Buenos días!"].map(slate),
        ["— ¿Y cuánto cuestan estos zapatos?"].map(slate),
        [
          sort({
            items: ["— ¡Buenos días!", "— Hola. ¿Cuánto cuesta esta chaqueta?", "— Cuesta 60 euros.", "— ¿Y cuánto cuestan estos zapatos?", "— Cuestan 45 euros.", "— ¡Gracias! ¡Adiós!"],
            explanation: "¡Muy bien! Esta chaqueta cuesta…; estos zapatos cuestan…",
          }),
        ],
      ],
    },
    {
      key: "escribe",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe la ropa.",
      rows: [
        ...[
          [["pantalones", "los ___"], ["falda", "la ___"], ["jersey", "el ___"], ["zapatos", "los ___"]],
          [["bufanda", "la ___"], ["vestido", "el ___"], ["chaqueta", "la ___"], ["banador", "el ___"]],
        ].map((row) => row.map(([x, t]) => group([[pic(`ropa-${x}`)], [box(t, { id: `w-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["w-pantalones", "pantalones", "los pantalones"], ["w-falda", "falda", "la falda"], ["w-jersey", "jersey", "el jersey"], ["w-zapatos", "zapatos", "los zapatos"],
              ["w-bufanda", "bufanda", "la bufanda"], ["w-vestido", "vestido", "el vestido"], ["w-chaqueta", "chaqueta", "la chaqueta"], ["w-banador", "bañador", "el bañador"],
            ],
            explanation: "¡Perfecto! Bañador se escribe con «ñ», como España. ¿Y tú? ¿Qué llevas hoy?",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira los dibujos y lee las frases.",
      rows: [
        [pic("lleva-camisa-falda"), pic("lleva-jersey-pantalones"), pic("tiempo-calor")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Paula lleva camisa y falda", "Martin llevo jersey", "En la playa hace calor", "La zapatos son de Paula", "¿Cuánto cuesta los pantalones?", "Me gusta esta camisa"],
            errors: { "Martin llevo jersey": "Martin lleva jersey", "La zapatos son de Paula": "Los zapatos son de Paula", "¿Cuánto cuesta los pantalones?": "¿Cuánto cuestan los pantalones?" },
            explanation: "Martin lleva, los zapatos y ¿cuánto cuestan los pantalones?",
          }),
        ],
        ["Paula lleva camisa y falda", "Martin llevo jersey"].map(slate),
        ["En la playa hace calor", "La zapatos son de Paula"].map(slate),
        ["¿Cuánto cuesta los pantalones?", "Me gusta esta camisa"].map(slate),
      ],
    },
  ],
};

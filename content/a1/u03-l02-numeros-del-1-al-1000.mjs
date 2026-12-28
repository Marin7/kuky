// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 2: Números del 1 al 1000 — Del 21 al 99, de cien en cien y hasta mil.
import { img, btn, box, group, card, choice, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const COLORS = ["blue", "green", "amber", "red", "slate"];
const num = ([n, word], i) => card({ img: `numero-${n}`, alt: `El número ${n}` }, word, { color: COLORS[i % 5] });
const cards = (list, k) => [list.slice(0, k), list.slice(k)].map((row) => row.map(num));
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const pic = (n) => img(`numero-${n}`, `El número ${n}`);
const sign = (name, alt, label) => group([[img(`viaje-${name}`, alt)], [box(label, { id: `v-${name}` })]]);
const guest = (name, alt, n) => group([[img(name, alt)], [`Habitación **${n}**`], [box("Número: ___", { id: `h-${name}` })]]);

const TALK = [
  "— Buenas tardes. ¿Cuánto cuesta la habitación?",
  "— Cuesta ochenta y cinco euros.",
  "— ¡Qué bien! ¿Y qué número es?",
  "— Es la habitación trescientos veintisiete.",
  "— Gracias. ¡Hasta luego!",
];

export default {
  lesson: "f6924d07-4b35-4ede-926e-4603c63f1cbd",
  pages: [
    {
      key: "veintiuno-veintinueve",
      title: "Del 21 al 29",
      description: "Mira el número y toca la tarjeta.",
      vocab: [
        ["veintiuno", "douăzeci și unu", "twenty-one"], ["veintidós", "douăzeci și doi", "twenty-two"], ["veintitrés", "douăzeci și trei", "twenty-three"],
        ["veinticuatro", "douăzeci și patru", "twenty-four"], ["veinticinco", "douăzeci și cinci", "twenty-five"], ["veintiséis", "douăzeci și șase", "twenty-six"],
        ["veintisiete", "douăzeci și șapte", "twenty-seven"], ["veintiocho", "douăzeci și opt", "twenty-eight"], ["veintinueve", "douăzeci și nouă", "twenty-nine"],
      ],
      rows: [
        ...cards([[21, "veintiuno"], [22, "veintidós"], [23, "veintitrés"], [24, "veinticuatro"], [25, "veinticinco"], [26, "veintiséis"], [27, "veintisiete"], [28, "veintiocho"], [29, "veintinueve"]], 5),
        ["20 + 1 = **veinti**uno\n20 + 5 = **veinti**cinco"],
      ],
    },
    {
      key: "treinta-noventa",
      title: "Del 31 al 99",
      description: "Mira el número y toca la tarjeta.",
      vocab: [
        ["treinta y uno", "treizeci și unu", "thirty-one"], ["cuarenta y dos", "patruzeci și doi", "forty-two"], ["cincuenta y tres", "cincizeci și trei", "fifty-three"],
        ["sesenta y cuatro", "șaizeci și patru", "sixty-four"], ["setenta y cinco", "șaptezeci și cinci", "seventy-five"], ["ochenta y seis", "optzeci și șase", "eighty-six"],
        ["noventa y siete", "nouăzeci și șapte", "ninety-seven"], ["noventa y nueve", "nouăzeci și nouă", "ninety-nine"],
      ],
      rows: [
        ["30 + 1 = treinta **y** uno\n40 + 2 = cuarenta **y** dos"],
        ...cards([[31, "treinta y uno"], [42, "cuarenta y dos"], [53, "cincuenta y tres"], [64, "sesenta y cuatro"], [75, "setenta y cinco"], [86, "ochenta y seis"], [97, "noventa y siete"], [99, "noventa y nueve"]], 4),
      ],
    },
    {
      key: "cien-en-cien",
      title: "De cien en cien",
      description: "Mira el número y toca la tarjeta.",
      vocab: [
        ["de cien en cien", "din o sută în o sută", "in hundreds"], ["cien", "o sută", "one hundred"], ["doscientos", "două sute", "two hundred"],
        ["trescientos", "trei sute", "three hundred"], ["cuatrocientos", "patru sute", "four hundred"], ["quinientos", "cinci sute", "five hundred"],
        ["seiscientos", "șase sute", "six hundred"], ["setecientos", "șapte sute", "seven hundred"], ["ochocientos", "opt sute", "eight hundred"],
        ["novecientos", "nouă sute", "nine hundred"], ["mil", "o mie", "one thousand"],
      ],
      rows: cards([[100, "cien"], [200, "doscientos"], [300, "trescientos"], [400, "cuatrocientos"], [500, "quinientos"], [600, "seiscientos"], [700, "setecientos"], [800, "ochocientos"], [900, "novecientos"], [1000, "mil"]], 5),
    },
    {
      key: "atencion",
      title: "¡Atención!",
      description: "",
      slide: true,
      vocab: [["ciento uno", "o sută unu", "one hundred and one"], ["doscientos / doscientas", "două sute (m. / f.)", "two hundred (m. / f.)"]],
      rows: [
        [
          group([[pic(100)], ["### Cien y ciento\n100 = **cien**\n101 = **ciento** uno"]]),
          group([[pic(42)], ["### ¿Con «y»?\n42 = cuarenta **y** dos\n102 = ciento dos"]]),
          group([[img("cosas-hotel", "Tres hoteles"), img("cosas-maleta", "Tres maletas")], ["### Masculino y femenino\n200 hoteles = **doscientos** hoteles\n200 maletas = **doscientas** maletas"]]),
        ],
      ],
    },
    {
      key: "cincuenta-quinientos",
      title: "¿50 o 500?",
      description: "Haz clic en un número y después en su palabra.",
      rows: [
        [pic(50), pic(500), pic(70)],
        [pic(700), pic(90), pic(900)],
        [word("setecientos"), word("noventa"), word("quinientos")],
        [word("cincuenta"), word("novecientos"), word("setenta")],
        [
          match({
            pairs: [["numero-50", "cincuenta"], ["numero-500", "quinientos"], ["numero-70", "setenta"], ["numero-700", "setecientos"], ["numero-90", "noventa"], ["numero-900", "novecientos"]],
            explanation: "¡Muy bien! 50, 70 y 90 terminan en «-nta»; 500, 700 y 900 terminan en «-ientos».",
          }),
        ],
      ],
    },
    {
      key: "con-y-sin-y",
      title: "¿Con «y» o sin «y»?",
      description: "Di el número. Después, arrastra el número a su grupo.",
      vocab: [["con", "cu", "with"], ["sin", "fără", "without"]],
      rows: [
        [
          group([["### Con «y»\n31 = treinta **y** uno"]], { id: "g-con" }),
          group([["### Sin «y»\n200 = doscientos"]], { id: "g-sin" }),
        ],
        [word("45"), word("26"), word("700"), word("88")],
        [word("205"), word("132"), word("320"), word("967")],
        [
          classify({
            prompt: "¿Dónde está cada número?",
            categories: [["g-con", "45", "88", "132", "967"], ["g-sin", "26", "700", "205", "320"]],
            explanation: "45 = cuarenta y cinco, 132 = ciento treinta y dos. Pero 26 = veintiséis y 205 = doscientos cinco, sin «y».",
          }),
        ],
      ],
    },
    {
      key: "elige",
      title: "¿Cómo se escribe?",
      description: "Elige la palabra correcta.",
      rows: [
        ...choice("¿Cómo se escribe el 67?", ["setenta y seis", "*sesenta y siete", "seiscientos siete"], "60 es sesenta y 7 es siete: sesenta y siete."),
        ...choice("¿Cómo se escribe el 104?", ["cien cuatro", "ciento y cuatro", "*ciento cuatro"], "100 es cien, pero 104 es ciento cuatro, sin «y»."),
        ...choice("¿Cómo se escribe el 515?", ["*quinientos quince", "cincuenta y cinco", "quinientos cincuenta"], "500 es quinientos y 15 es quince: quinientos quince."),
        ...choice("¿Cómo se escribe el 1000?", ["diez cien", "*mil", "un mil"], "1000 es mil, una palabra muy corta."),
      ],
    },
    {
      key: "palabra-falta",
      title: "La palabra que falta",
      description: "Mira el número y arrastra la palabra a su lugar.",
      rows: [
        [box("106 = ___ seis", { id: "f-106" }), box("248 = doscientos ___ y ocho", { id: "f-248" })],
        [box("573 = ___ setenta y tres", { id: "f-573" }), box("739 = ___ treinta y nueve", { id: "f-739" })],
        [box("926 = novecientos ___", { id: "f-926" }), box("1000 = ___", { id: "f-1000" })],
        [group([["cuarenta", "mil", "cien", "setecientos"].map((w) => word(w)), ["quinientos", "ciento", "veintiséis", "catorce"].map((w) => word(w))])],
        [
          drag({
            items: ["cuarenta", "mil", "cien", "setecientos", "quinientos", "ciento", "veintiséis", "catorce"],
            targets: [["f-106", "ciento"], ["f-248", "cuarenta"], ["f-573", "quinientos"], ["f-739", "setecientos"], ["f-926", "veintiséis"], ["f-1000", "mil"]],
            explanation: "¡Perfecto! Primero 100, 200, 300… y después el número pequeño.",
          }),
        ],
      ],
    },
    {
      key: "doscientos-doscientas",
      title: "¿Doscientos o doscientas?",
      description: "Arrastra cada palabra a su grupo.",
      rows: [
        [
          group([["### 200: doscientos"], [img("cosas-hotel", "Tres hoteles")]], { id: "g-os" }),
          group([["### 200: doscientas"], [img("cosas-maleta", "Tres maletas")]], { id: "g-as" }),
        ],
        [word("libros"), word("casas"), word("fotos"), word("euros")],
        [word("llaves"), word("kilómetros"), word("museos"), word("habitaciones")],
        [
          classify({
            prompt: "¿Doscientos o doscientas?",
            categories: [["g-os", "libros", "euros", "kilómetros", "museos"], ["g-as", "casas", "fotos", "llaves", "habitaciones"]],
            explanation: "Los libros → doscientos libros. Las casas → doscientas casas. ¡Atención! La foto es femenino: doscientas fotos.",
          }),
        ],
      ],
    },
    {
      key: "menor-mayor",
      title: "De menor a mayor",
      description: "Ordena los números, del pequeño al grande.",
      vocab: [["de menor a mayor", "de la mic la mare", "from smallest to largest"]],
      rows: [
        ["veintinueve", "treinta y ocho", "noventa y dos", "ciento diez"].map((w) => word(w)),
        ["doscientos uno", "quinientos", "setecientos", "mil"].map((w) => word(w)),
        [
          sort({
            items: ["veintinueve", "treinta y ocho", "noventa y dos", "ciento diez", "doscientos uno", "quinientos", "setecientos", "mil"],
            explanation: "¡Genial! 29, 38, 92, 110, 201, 500, 700 y 1000.",
          }),
        ],
      ],
    },
    {
      key: "que-habitacion",
      title: "¿Qué habitación es?",
      description: "Están en un hotel grande. Lee y escribe el número con cifras: 101, 102…",
      vocab: [["la habitación", "camera", "room"], ["la cifra", "cifra", "digit"], ["Están en un hotel", "Sunt într-un hotel", "They are in a hotel"]],
      rows: [
        [
          guest("paula", "Paula, la profesora, sonríe", "ciento cinco"),
          guest("martin", "Martin, un chico con barba que sonríe", "setecientos cuarenta y dos"),
          guest("chica", "Chica, una gata gris con ojos verdes", "trescientos dieciocho"),
        ],
        [
          guest("gente-turista-la", "Una turista", "quinientos sesenta"),
          guest("gente-turista-el", "Un turista", "novecientos noventa y nueve"),
          guest("gente-mujer", "Una mujer", "cuatrocientos veintitrés"),
        ],
        [
          blanks({
            blanks: [["h-paula", "105"], ["h-martin", "742"], ["h-chica", "318"], ["h-gente-turista-la", "560"], ["h-gente-turista-el", "999"], ["h-gente-mujer", "423"]],
            explanation: "¡Muy bien! Ya tienen sus llaves. ¡Y Chica está en el hotel!",
          }),
        ],
      ],
    },
    {
      key: "numeros-viaje",
      title: "Números de viaje",
      description: "Mira el número y escribe la palabra que falta.",
      vocab: [["el vuelo", "zborul", "flight"], ["el tren", "trenul", "train"], ["el kilómetro", "kilometrul", "kilometre"], ["el euro", "euro", "euro"]],
      rows: [
        [
          sign("tren-128", "Un tren con el número 128", "El tren ciento ___"),
          sign("vuelo-900", "Un avión con el número 900", "El vuelo ___"),
          sign("habitacion-214", "La puerta de una habitación con el número 214", "La habitación doscientos ___"),
        ],
        [
          sign("precio-75", "Una etiqueta de precio: 75 €", "___ y cinco euros"),
          sign("km-barcelona", "Un cartel en la carretera: Barcelona, 620 km", "Barcelona: ___ veinte kilómetros"),
          sign("km-sevilla", "Un cartel en la carretera: Sevilla, 530 km", "Sevilla: ___ treinta kilómetros"),
        ],
        [
          blanks({
            blanks: [["v-tren-128", "veintiocho"], ["v-vuelo-900", "novecientos"], ["v-habitacion-214", "catorce"], ["v-precio-75", "setenta"], ["v-km-barcelona", "seiscientos"], ["v-km-sevilla", "quinientos"]],
            explanation: "¡Buen viaje! Ya conoces los números del tren, del avión y del hotel.",
          }),
        ],
      ],
    },
    {
      key: "en-el-hotel",
      title: "En el hotel",
      description: "Martin está en un hotel. Ordena las frases.",
      vocab: [["¿Cuánto cuesta?", "Cât costă?", "How much is it?"], ["Cuesta 85 euros", "Costă 85 de euro", "It costs 85 euros"], ["Gracias", "Mulțumesc", "Thank you"]],
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), img("viaje-precio-85", "Una etiqueta de precio: 85 €"), img("viaje-habitacion-327", "La puerta de una habitación con el número 327")],
        ...[2, 0, 4, 1, 3].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! «¿Cuánto cuesta?» → «Cuesta ochenta y cinco euros»." })],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [
          findErrors({
            prompt: "Toca los tres números que están mal.",
            items: ["31 = treinta y uno", "84 = ochenta cuatro", "107 = cien siete", "250 = doscientos cincuenta", "500 = cincocientos", "700 = setecientos", "923 = novecientos veintitrés", "1000 = mil"],
            errors: { "84 = ochenta cuatro": "84 = ochenta y cuatro", "107 = cien siete": "107 = ciento siete", "500 = cincocientos": "500 = quinientos" },
            explanation: "84 es ochenta y cuatro, con «y»; 107 es ciento siete y 500 es quinientos.",
          }),
        ],
        ["31 = treinta y uno", "84 = ochenta cuatro"].map(slate),
        ["107 = cien siete", "250 = doscientos cincuenta"].map(slate),
        ["500 = cincocientos", "700 = setecientos"].map(slate),
        ["923 = novecientos veintitrés", "1000 = mil"].map(slate),
      ],
    },
  ],
};

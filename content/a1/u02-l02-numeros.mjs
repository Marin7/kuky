// A1 · Unidad 2 (Mi casa es tu casa) · Lección 2: Números — Del 1 al 20 y de diez en diez hasta 100.
import { img, btn, box, group, card, choice, drag, match, sort, classify, blanks, findErrors } from "../lib/blocks.mjs";

const COLORS = ["blue", "green", "amber", "red", "slate"];
// Flip card: the digits and that many suitcases (numero-<n>) in front, the word behind.
const num = (n, word, i) => card({ img: `numero-${n}`, alt: `El número ${n}` }, word, { color: COLORS[i % 5] });
const cards = (list) => [list.slice(0, 5), list.slice(5)].map((row) => row.map(([n, word], i) => num(n, word, i)));
const word = (w, o) => btn(w, { color: "blue", ...o });
const sign = (name, alt, label) => group([[img(`cartel-${name}`, alt)], [box(label, { id: `c-${name}` })]]);
const age = (name, alt, text) => group([[img(name, alt)], [text], [box("___ años", { id: `a-${name}` })]]);

export default {
  lesson: "aba79424-c95d-4038-a9b8-168a0429c257",
  pages: [
    {
      key: "uno-diez",
      title: "Del 1 al 10",
      description: "Mira el número y toca la tarjeta.",
      vocab: [
        ["el número", "numărul", "number"],
        ["uno", "unu", "one"], ["dos", "doi", "two"], ["tres", "trei", "three"], ["cuatro", "patru", "four"], ["cinco", "cinci", "five"],
        ["seis", "șase", "six"], ["siete", "șapte", "seven"], ["ocho", "opt", "eight"], ["nueve", "nouă", "nine"], ["diez", "zece", "ten"],
      ],
      rows: cards([[1, "uno"], [2, "dos"], [3, "tres"], [4, "cuatro"], [5, "cinco"], [6, "seis"], [7, "siete"], [8, "ocho"], [9, "nueve"], [10, "diez"]]),
    },
    {
      key: "once-veinte",
      title: "Del 11 al 20",
      description: "Mira el número y toca la tarjeta.",
      vocab: [
        ["once", "unsprezece", "eleven"], ["doce", "doisprezece", "twelve"], ["trece", "treisprezece", "thirteen"], ["catorce", "paisprezece", "fourteen"],
        ["quince", "cincisprezece", "fifteen"], ["dieciséis", "șaisprezece", "sixteen"], ["diecisiete", "șaptesprezece", "seventeen"],
        ["dieciocho", "optsprezece", "eighteen"], ["diecinueve", "nouăsprezece", "nineteen"], ["veinte", "douăzeci", "twenty"],
      ],
      rows: [
        ...cards([[11, "once"], [12, "doce"], [13, "trece"], [14, "catorce"], [15, "quince"], [16, "dieciséis"], [17, "diecisiete"], [18, "dieciocho"], [19, "diecinueve"], [20, "veinte"]]),
        ["10 + 7 = **dieci**siete\n10 + 8 = **dieci**ocho"],
      ],
    },
    {
      key: "diez-en-diez",
      title: "De diez en diez",
      description: "Mira el número y toca la tarjeta.",
      vocab: [
        ["de diez en diez", "din zece în zece", "in tens"],
        ["treinta", "treizeci", "thirty"], ["cuarenta", "patruzeci", "forty"], ["cincuenta", "cincizeci", "fifty"], ["sesenta", "șaizeci", "sixty"],
        ["setenta", "șaptezeci", "seventy"], ["ochenta", "optzeci", "eighty"], ["noventa", "nouăzeci", "ninety"], ["cien", "o sută", "one hundred"],
      ],
      rows: cards([[10, "diez"], [20, "veinte"], [30, "treinta"], [40, "cuarenta"], [50, "cincuenta"], [60, "sesenta"], [70, "setenta"], [80, "ochenta"], [90, "noventa"], [100, "cien"]]),
    },
    {
      key: "cuantos-hay",
      title: "¿Cuántos hay?",
      description: "Cuenta. Haz clic en un dibujo y después en su número.",
      vocab: [["¿Cuántos hay?", "Câți / câte sunt?", "How many are there?"], ["contar", "a număra", "to count"]],
      rows: [
        [img("cuenta-gatos", "Unos gatos grises"), img("cuenta-taxis", "Unos taxis blancos"), img("cuenta-libros", "Unos libros verdes")],
        [img("cuenta-cafes", "Unas tazas de café"), img("cuenta-aviones", "Unos aviones en el cielo"), img("cuenta-hoteles", "Unos hoteles")],
        [word("siete"), word("cuatro"), word("tres")],
        [word("nueve"), word("seis"), word("cinco")],
        [
          match({
            pairs: [["cuenta-gatos", "tres"], ["cuenta-taxis", "cinco"], ["cuenta-libros", "nueve"], ["cuenta-cafes", "cuatro"], ["cuenta-aviones", "siete"], ["cuenta-hoteles", "seis"]],
            explanation: "¡Muy bien! Tres gatos, cuatro cafés, cinco taxis, seis hoteles, siete aviones y nueve libros.",
          }),
        ],
      ],
    },
    {
      key: "numero-falta",
      title: "¿Qué número falta?",
      description: "Arrastra el número a su lugar.",
      rows: [
        [box("seis · siete · ___", { id: "f-8" }), box("nueve · diez · ___", { id: "f-11" })],
        [box("once · ___ · trece", { id: "f-12" }), box("trece · ___ · quince", { id: "f-14" })],
        [box("quince · ___ · diecisiete", { id: "f-16" }), box("dieciocho · diecinueve · ___", { id: "f-20" })],
        [group([[word("catorce"), word("veinte"), word("ocho"), word("dos")], [word("dieciséis"), word("once"), word("cuatro"), word("doce")]])],
        [
          drag({
            items: ["catorce", "veinte", "ocho", "dos", "dieciséis", "once", "cuatro", "doce"],
            targets: [["f-8", "ocho"], ["f-11", "once"], ["f-12", "doce"], ["f-14", "catorce"], ["f-16", "dieciséis"], ["f-20", "veinte"]],
            explanation: "¡Perfecto! Ya cuentas del uno al veinte.",
          }),
        ],
      ],
    },
    {
      key: "menor-mayor",
      title: "De menor a mayor",
      description: "Ordena los números: 10, 20, 30…",
      vocab: [["de menor a mayor", "de la mic la mare", "from smallest to largest"]],
      rows: [
        ["diez", "veinte", "treinta", "cuarenta", "cincuenta"].map((w) => word(w)),
        ["sesenta", "setenta", "ochenta", "noventa", "cien"].map((w) => word(w)),
        [
          sort({
            items: ["diez", "veinte", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa", "cien"],
            explanation: "¡Genial! Ya cuentas de diez en diez hasta cien.",
          }),
        ],
      ],
    },
    {
      key: "tres-trece-treinta",
      title: "¿Tres, trece o treinta?",
      description: "Elige la palabra correcta.",
      rows: [
        ...choice("¿Cómo se escribe el 13?", ["tres", "*trece", "treinta"], "3 es tres, 13 es trece y 30 es treinta."),
        ...choice("¿Cómo se escribe el 40?", ["cuatro", "catorce", "*cuarenta"], "4 es cuatro, 14 es catorce y 40 es cuarenta."),
        ...choice("¿Cómo se escribe el 15?", ["*quince", "cinco", "cincuenta"], "5 es cinco, 15 es quince y 50 es cincuenta."),
        ...choice("¿Cómo se escribe el 60?", ["dieciséis", "*sesenta", "setenta"], "60 es sesenta, con S, como seis. 70 es setenta, con T, como siete."),
      ],
    },
    {
      key: "pequeno-grande",
      title: "¿Pequeño o grande?",
      description: "Arrastra cada número a su grupo.",
      vocab: [["pequeño", "mic", "small"], ["grande", "mare", "big"], ["más de", "mai mult de", "more than"]],
      rows: [
        [
          group([["### Del 1 al 10"], [img("numero-5", "El número 5")]], { id: "g-10" }),
          group([["### Del 11 al 20"], [img("numero-15", "El número 15")]], { id: "g-20" }),
          group([["### Más de 20"], [img("numero-50", "El número 50")]], { id: "g-100" }),
        ],
        [word("setenta"), word("doce"), word("siete")],
        [word("nueve"), word("noventa"), word("diecinueve")],
        [word("trece"), word("tres"), word("treinta")],
        [
          classify({
            prompt: "¿En qué grupo está cada número?",
            categories: [["g-10", "siete", "nueve", "tres"], ["g-20", "doce", "diecinueve", "trece"], ["g-100", "setenta", "noventa", "treinta"]],
            explanation: "Mira el final: treinta, setenta y noventa terminan en «-nta» y son más de 20.",
          }),
        ],
      ],
    },
    {
      key: "numeros-viaje",
      title: "Números de viaje",
      description: "Mira el número y escribe la palabra.",
      vocab: [
        ["el viaje", "călătoria", "trip"], ["la habitación", "camera", "room"], ["la puerta", "poarta (de îmbarcare); ușa", "gate; door"],
        ["la maleta", "valiza", "suitcase"], ["el euro", "euro", "euro"], ["el kilómetro", "kilometrul", "kilometre"],
      ],
      rows: [
        [
          sign("taxi", "Un taxi blanco con el número 8", "El taxi ___"),
          sign("puerta", "Un cartel del aeropuerto con un avión y el número 11", "La puerta ___"),
          sign("habitacion", "La puerta de una habitación de hotel con el número 15", "La habitación ___"),
        ],
        [
          sign("maleta", "Una maleta en una báscula: 20 kg", "La maleta: ___ kilos"),
          sign("precio", "Una etiqueta de precio: 50 €", "___ euros"),
          sign("kilometros", "Un cartel en la carretera: Madrid, 100 km", "Madrid: ___ kilómetros"),
        ],
        [
          blanks({
            blanks: [["c-taxi", "ocho"], ["c-puerta", "once"], ["c-habitacion", "quince"], ["c-maleta", "veinte"], ["c-precio", "cincuenta"], ["c-kilometros", "cien"]],
            explanation: "¡Buen viaje! Ya conoces los números del taxi, del hotel y del avión.",
          }),
        ],
      ],
    },
    {
      key: "cuantos-anos",
      title: "¿Cuántos años tienen?",
      description: "Lee y escribe el número con cifras: 10, 20…",
      vocab: [["tiene", "are (el, ea)", "he / she has"], ["tienen", "au (ei, ele)", "they have"], ["la cifra", "cifra", "digit"]],
      rows: [
        [
          age("familia-abuelo", "Un hombre mayor con gafas y bigote gris", "Mi abuelo tiene **noventa** años."),
          age("familia-abuela", "Una mujer mayor con el pelo gris", "Mi abuela tiene **ochenta** años."),
          age("familia-madre", "Una mujer con el pelo castaño y camiseta roja", "Mi madre tiene **sesenta** años."),
        ],
        [
          age("familia-hermano", "Un chico con el pelo negro y camiseta verde", "Mi hermano tiene **cuarenta** años."),
          age("familia-primo", "Un chico rubio con el pelo rizado", "Mi primo tiene **diecisiete** años."),
          age("chica", "Chica, una gata gris con ojos verdes", "Mi gata Chica tiene **seis** años."),
        ],
        [
          blanks({
            blanks: [["a-familia-abuelo", "90"], ["a-familia-abuela", "80"], ["a-familia-madre", "60"], ["a-familia-hermano", "40"], ["a-familia-primo", "17"], ["a-chica", "6"]],
            explanation: "¡Muy bien! Para decir la edad usamos «tener»: tiene seis años.",
          }),
        ],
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
            items: ["12 = doce", "13 = tres", "18 = dieciocho", "40 = catorce", "50 = cincuenta", "70 = sesenta", "90 = noventa", "100 = cien"],
            errors: { "13 = tres": "13 = trece", "40 = catorce": "40 = cuarenta", "70 = sesenta": "70 = setenta" },
            explanation: "13 es trece, 40 es cuarenta y 70 es setenta, con T, como siete.",
          }),
        ],
        ["12 = doce", "13 = tres", "18 = dieciocho", "40 = catorce"].map((w) => btn(w, { color: "slate", size: "LARGE" })),
        ["50 = cincuenta", "70 = sesenta", "90 = noventa", "100 = cien"].map((w) => btn(w, { color: "slate", size: "LARGE" })),
      ],
    },
  ],
};

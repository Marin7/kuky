// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 1: Los días de la semana y los meses del año — De lunes a domingo y de enero a diciembre.
import { img, btn, box, group, card, question, blanks, drag, match, sort, findErrors } from "../lib/blocks.mjs";

const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const plain = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const DAYS = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const LETTER = Object.fromEntries(DAYS.map((d, i) => [d, "LMXJVSD"[i]]));
const dayPic = (d) => img(`dia-${plain(d)}`, `Una semana; el día marcado tiene la letra ${LETTER[d]}`);
const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const MONTH_ALT = ["nieve", "un corazón", "flores y un mărțișor", "lluvia y un paraguas", "tres flores", "el sol", "la playa", "un helado", "un libro y un lápiz", "tres hojas", "una nube y lluvia", "un árbol de Navidad"];
const monthPic = (m) => { const i = MONTHS.indexOf(m); return img(`mes-${m}`, `Un calendario con el número ${i + 1} y ${MONTH_ALT[i]}`); };
const DATE_ALT = {
  "fecha-reyes": "Calendario: ENE, 6, una corona", "fecha-corazon": "Calendario: FEB, 14, un corazón", "fecha-flores": "Calendario: MAY, 1, tres flores",
  "fecha-playa": "Calendario: JUL, 20, la playa", "fecha-bandera": "Calendario: OCT, 12, la bandera de España", "fecha-arbol": "Calendario: DIC, 25, un árbol de Navidad",
  "fecha-tarta": "Calendario: JUL, 12, una tarta de cumpleaños",
};
const datePic = (x) => img(x, DATE_ALT[x]);
const CAL_ALT = {
  "calendario-un-lunes": "Un mes; un día marcado, en la columna L", "calendario-los-lunes": "Un mes; cuatro días marcados, en la columna L", "calendario-un-sabado": "Un mes; un día marcado, en la columna S",
  "calendario-los-domingos": "Un mes; cuatro días marcados, en la columna D", "calendario-un-jueves": "Un mes; un día marcado, en la columna J", "calendario-los-viernes": "Un mes; cuatro días marcados, en la columna V",
};
const calPic = (x) => img(x, CAL_ALT[x]);

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

const AGENDA = [["El museo", "lunes"], ["El café", "martes"], ["El libro", "miércoles"], ["La paella", "jueves"], ["El avión", "viernes"], ["La playa", "sábado"], ["Los churros", "domingo"]];
const TALK = [
  "— ¡Hola, Martin! ¿Qué día es hoy?", "— Hoy es martes, 10 de julio.", "— ¡El jueves es mi cumpleaños!",
  "— ¿El jueves? ¿El 12 de julio?", "— Sí, el 12 de julio. ¿Y cuándo es tu cumpleaños?", "— Mi cumpleaños es el 20 de mayo.",
];

export default {
  lesson: "f560c543-2ebf-4506-8805-370342a5a4ee",
  pages: [
    {
      key: "la-semana",
      title: "La semana",
      description: "",
      slide: true,
      vocab: [
        ["el día", "ziua", "the day"], ["la semana", "săptămâna", "the week"], ["el fin de semana", "weekendul", "the weekend"],
        ["de lunes a viernes", "de luni până vineri", "from Monday to Friday"],
      ],
      rows: [
        [
          img("semana", "Los siete días: lunes, martes, miércoles, jueves, viernes, sábado y domingo"),
          group([["### Una semana = 7 días"], ["Azul: de lunes a viernes.\nNaranja: el **fin de semana**, sábado y domingo."], ["La letra X = miércoles."]]),
        ],
      ],
    },
    {
      key: "los-dias",
      title: "¿Qué día es?",
      description: "Mira la letra y di el día. Después, toca la tarjeta.",
      vocab: [
        ["el lunes", "luni", "Monday"], ["el martes", "marți", "Tuesday"], ["el miércoles", "miercuri", "Wednesday"], ["el jueves", "joi", "Thursday"],
        ["el viernes", "vineri", "Friday"], ["el sábado", "sâmbătă", "Saturday"], ["el domingo", "duminică", "Sunday"],
      ],
      rows: [DAYS.slice(0, 4), DAYS.slice(4)].map((r) => r.map((d) => card({ img: `dia-${plain(d)}`, alt: `Una semana; el día marcado tiene la letra ${LETTER[d]}`, label: "¿Qué día es?" }, `el ${d}`, { color: "blue" }))),
    },
    {
      key: "en-orden",
      title: "De lunes a domingo",
      description: "Ordena los días de la semana.",
      rows: [
        ["jueves", "domingo", "martes", "viernes"].map((w) => word(w)),
        ["lunes", "sábado", "miércoles"].map((w) => word(w)),
        [sort({ items: DAYS, explanation: "¡Muy bien! En España, el primer día de la semana es el lunes." })],
      ],
    },
    {
      key: "hoy-y-manana",
      title: "Hoy y mañana",
      description: "El dibujo es hoy. ¿Qué día es mañana?",
      vocab: [["hoy", "azi", "today"], ["mañana", "mâine", "tomorrow"], ["¿Qué día es hoy?", "Ce zi este azi?", "What day is it today?"], ["después", "după aceea", "then, afterwards"]],
      rows: [
        ...askRow([
          ["h1", [[dayPic("lunes")], ["Hoy es lunes. Mañana es ___."]], ["martes", "domingo", "jueves"], [1, 0, 2], "Después del lunes, el martes."],
          ["h2", [[dayPic("miércoles")], ["Hoy es miércoles. Mañana es ___."]], ["jueves", "viernes", "martes"], [2, 1, 0], "Después del miércoles, el jueves."],
          ["h3", [[dayPic("viernes")], ["Hoy es viernes. Mañana es ___."]], ["sábado", "lunes", "jueves"], [0, 2, 1], "Después del viernes, ¡el fin de semana! El sábado."],
        ]),
      ],
    },
    {
      key: "la-agenda",
      title: "La semana de Paula",
      description: "Paula está de viaje. Mira su semana y arrastra cada día a su lugar.",
      vocab: [["¿Cuándo?", "Când?", "When?"], ["el lunes", "luni (lunea aceasta)", "on Monday"], ["estar de viaje", "a fi în călătorie", "to be travelling"]],
      rows: [
        [img("agenda-paula", "La semana de Paula. L: un museo. M: un café. X: un libro. J: una paella. V: un avión. S: la playa. D: churros")],
        AGENDA.slice(0, 4).map(([x, d]) => box(`${x} es…`, { id: `a-${plain(d)}` })),
        AGENDA.slice(4).map(([x, d]) => box(`${x}${x.startsWith("Los") ? " son…" : " es…"}`, { id: `a-${plain(d)}` })),
        [group([["el viernes", "el lunes", "el domingo", "el jueves"].map((w) => word(w)), ["el martes", "el sábado", "el miércoles"].map((w) => word(w))])],
        [
          drag({
            items: ["el viernes", "el lunes", "el domingo", "el jueves", "el martes", "el sábado", "el miércoles"],
            targets: AGENDA.map(([, d]) => [`a-${plain(d)}`, `el ${d}`]),
            explanation: "¡Genial! ¿Cuándo? El lunes, el martes… Los días tienen «el».",
          }),
        ],
      ],
    },
    {
      key: "el-o-los",
      title: "El lunes, los lunes",
      description: "",
      slide: true,
      vocab: [["el lunes", "luni", "on Monday"], ["los lunes", "lunea (în fiecare luni)", "on Mondays"], ["siempre", "mereu", "always"], ["los sábados", "sâmbăta", "on Saturdays"]],
      rows: [
        [
          group([[calPic("calendario-un-lunes")], ["### **el** lunes\nUn día."]]),
          group([[calPic("calendario-los-lunes")], ["### **los** lunes\nSiempre."]]),
        ],
        ["el martes → los martes / el sábado → los sábado**s** / el domingo → los domingo**s**"],
      ],
    },
    {
      key: "uno-o-siempre",
      title: "¿Un día o siempre?",
      description: "Mira el calendario y elige.",
      vocab: [["el calendario", "calendarul", "the calendar"]],
      rows: [
        ...askRow([
          ["c1", [[calPic("calendario-un-sabado")]], ["el sábado", "los sábados"], [1, 0], "Es un día: el sábado."],
          ["c2", [[calPic("calendario-los-domingos")]], ["los domingos", "el domingo"], [0, 1], "Son todos los domingos: los domingos."],
        ]),
        ...askRow([
          ["c3", [[calPic("calendario-los-viernes")]], ["los viernes", "el viernes"], [1, 0], "Son cuatro: los viernes. La palabra «viernes» no cambia."],
          ["c4", [[calPic("calendario-un-jueves")]], ["el jueves", "los jueves"], [0, 1], "Es un día: el jueves."],
        ]),
      ],
    },
    {
      key: "los-meses",
      title: "Los meses del año",
      description: "Mira el número y di el mes. Después, toca la tarjeta.",
      vocab: [
        ["el mes / los meses", "luna / lunile", "the month / the months"], ["el año", "anul", "the year"],
        ["enero", "ianuarie", "January"], ["febrero", "februarie", "February"], ["marzo", "martie", "March"], ["abril", "aprilie", "April"], ["mayo", "mai", "May"], ["junio", "iunie", "June"],
        ["julio", "iulie", "July"], ["agosto", "august", "August"], ["septiembre", "septembrie", "September"], ["octubre", "octombrie", "October"], ["noviembre", "noiembrie", "November"], ["diciembre", "decembrie", "December"],
      ],
      rows: [0, 4, 8].map((n) => MONTHS.slice(n, n + 4).map((m) => { const p = monthPic(m); return card({ img: p.image, alt: p.alt, label: "¿Qué mes es?" }, m, { color: "green" }); })),
    },
    {
      key: "une-los-meses",
      title: "Une el dibujo y el mes",
      description: "Haz clic en un dibujo y después en su mes.",
      rows: [
        ["agosto", "enero", "diciembre", "mayo"].map(monthPic),
        ["febrero", "octubre", "julio", "abril"].map(monthPic),
        ["mayo", "julio", "enero", "octubre"].map((w) => word(w)),
        ["diciembre", "abril", "agosto", "febrero"].map((w) => word(w)),
        [match({ pairs: ["agosto", "enero", "diciembre", "mayo", "febrero", "octubre", "julio", "abril"].map((m) => [`mes-${m}`, m]), explanation: "¡Perfecto! Enero es el mes 1 y diciembre es el mes 12." })],
      ],
    },
    {
      key: "que-mes-falta",
      title: "¿Qué mes falta?",
      description: "Escribe el mes.",
      vocab: [["falta", "lipsește", "is missing"]],
      rows: [
        [box("enero, febrero, ___", { id: "f-marzo" }), box("abril, mayo, ___", { id: "f-junio" })],
        [box("junio, ___, agosto", { id: "f-julio" }), box("agosto, ___, octubre", { id: "f-septiembre" })],
        [box("octubre, ___, diciembre", { id: "f-noviembre" }), box("noviembre, diciembre, ___", { id: "f-enero" })],
        [
          blanks({
            blanks: [["f-marzo", "marzo"], ["f-junio", "junio"], ["f-julio", "julio"], ["f-septiembre", "septiembre", "setiembre"], ["f-noviembre", "noviembre"], ["f-enero", "enero"]],
            explanation: "¡Muy bien! Después de diciembre, otra vez enero.",
          }),
        ],
      ],
    },
    {
      key: "la-fecha",
      title: "La fecha",
      description: "",
      slide: true,
      vocab: [["la fecha", "data", "the date"], ["Hoy es 12 de octubre", "Azi este 12 octombrie", "Today is the 12th of October"], ["el 12 de octubre", "pe 12 octombrie", "on the 12th of October"], ["la fiesta", "sărbătoarea", "the holiday"]],
      rows: [
        [
          img("fecha-hoy", "Un calendario: lunes, 12 de octubre"),
          group([["### ¿Qué día es hoy?\nHoy es lunes, 12 **de** octubre."], ["### ¿Cuándo es la fiesta?\nEs **el** 12 **de** octubre."]]),
        ],
      ],
    },
    {
      key: "que-fecha-es",
      title: "¿Qué fecha es?",
      description: "Arrastra cada fecha a su calendario.",
      vocab: [["la Navidad", "Crăciunul", "Christmas"], ["los Reyes Magos", "cei trei crai (6 ianuarie)", "the Three Kings (6 January)"]],
      rows: [
        ...[["fecha-corazon", "fecha-arbol", "fecha-playa"], ["fecha-bandera", "fecha-reyes", "fecha-flores"]].map((r) => r.map((x) => group([[datePic(x)], [box("", { id: `d-${x}` })]]))),
        [group([["el 6 de enero", "el 12 de octubre", "el 14 de febrero"].map((w) => word(w)), ["el 20 de julio", "el 1 de mayo", "el 25 de diciembre"].map((w) => word(w))])],
        [
          drag({
            items: ["el 6 de enero", "el 12 de octubre", "el 14 de febrero", "el 20 de julio", "el 1 de mayo", "el 25 de diciembre"],
            targets: [["d-fecha-corazon", "el 14 de febrero"], ["d-fecha-arbol", "el 25 de diciembre"], ["d-fecha-playa", "el 20 de julio"], ["d-fecha-bandera", "el 12 de octubre"], ["d-fecha-reyes", "el 6 de enero"], ["d-fecha-flores", "el 1 de mayo"]],
            explanation: "¡Genial! El 25 de diciembre es Navidad y el 6 de enero, en España, es el día de los Reyes Magos.",
          }),
        ],
      ],
    },
    {
      key: "el-cumpleanos",
      title: "¿Cuándo es tu cumpleaños?",
      description: "Paula habla con Martin. Ordena las frases.",
      vocab: [["el cumpleaños", "ziua de naștere", "the birthday"], ["¿Cuándo es tu cumpleaños?", "Când este ziua ta?", "When is your birthday?"]],
      rows: [
        [datePic("fecha-tarta")],
        ...[4, 1, 3, 0, 5, 2].map((i) => [TALK[i]]),
        [sort({ items: TALK, explanation: "¡Muy bien! «¿Cuándo es?» → «Es el 12 de julio»." })],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "Mira los días y las fechas.",
      rows: [
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["Hoy es martes", "Hoy es 5 mayo", "La fiesta es el sábado", "Los domingo estoy en casa", "Mi cumpleaños es en 3 de abril", "Mañana es 20 de junio"],
            errors: { "Hoy es 5 mayo": "Hoy es 5 de mayo", "Los domingo estoy en casa": "Los domingos estoy en casa", "Mi cumpleaños es en 3 de abril": "Mi cumpleaños es el 3 de abril" },
            explanation: "El número + de + el mes: 5 de mayo. ¿Cuándo? El 3 de abril. Siempre: los domingos.",
          }),
        ],
        ["Hoy es martes", "Hoy es 5 mayo"].map(slate),
        ["La fiesta es el sábado", "Los domingo estoy en casa"].map(slate),
        ["Mi cumpleaños es en 3 de abril", "Mañana es 20 de junio"].map(slate),
      ],
    },
  ],
};

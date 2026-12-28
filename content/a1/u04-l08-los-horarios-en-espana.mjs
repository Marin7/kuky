// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 8: Los horarios en España — A qué hora se come, se trabaja y se cena en España.
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const ALT = {
  "rutina-desayunar": "Paula con café, pan y zumo; por la ventana sale el sol", "rutina-comer": "Paula con una paella; son las dos de la tarde", "horario-merienda": "Paula con una taza y churros; son las seis", "rutina-cenar": "Paula con una ensalada; son las nueve de la noche",
  "horario-comidas": "Cuatro dibujos de Paula: 8:00, café y pan; 14:30, paella; 18:00, churros; 21:30, ensalada",
  "horario-tienda": "Un cartel con una camiseta: 10:00–14:00 y 17:00–20:30", "horario-banco": "Un cartel con el símbolo del euro: 8:30–14:00", "horario-restaurante": "Un cartel con un tenedor y un cuchillo: 13:00–16:00 y 20:00–24:00",
  "horario-museo": "Un cartel con un edificio antiguo: 10:00–19:00", "horario-farmacia": "Un cartel con una cruz verde: 24 horas",
  "tienda-abierta": "Una tienda de ropa con luz y una mujer en la puerta", "tienda-cerrada": "Una tienda sin luz y sin gente",
};
const pic = (name, o) => img(name, ALT[name], o);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, back) => card({ img: `horario-${name}`, alt: ALT[`horario-${name}`], label: "¿Qué lugar es?" }, back, { color: "green" });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "bf357c13-8c5e-46ee-bc90-38ecb8f09842",
  pages: [
    {
      key: "las-comidas",
      title: "Las comidas en España",
      description: "",
      slide: true,
      vocab: [["el horario", "programul, orarul", "timetable, opening hours"], ["el desayuno", "micul dejun", "breakfast"], ["la comida", "prânzul", "lunch"], ["la merienda", "gustarea de după-amiază", "afternoon snack"], ["la cena", "cina", "dinner"]],
      rows: [[
        group([[pic("rutina-desayunar")], ["### El desayuno\na las ocho"]]),
        group([[pic("rutina-comer")], ["### La comida\na las dos y media"]]),
        group([[pic("horario-merienda")], ["### La merienda\na las seis"]]),
        group([[pic("rutina-cenar")], ["### La cena\na las nueve y media"]]),
      ]],
    },
    {
      key: "une-comidas",
      title: "¿A qué hora?",
      description: "Mira las horas y une.",
      rows: [
        [pic("horario-comidas")],
        [slate("el desayuno"), word("a las seis de la tarde", { size: "LARGE" })], [slate("la comida"), word("a las ocho de la mañana", { size: "LARGE" })], [slate("la merienda"), word("a las nueve y media de la noche", { size: "LARGE" })], [slate("la cena"), word("a las dos y media de la tarde", { size: "LARGE" })],
        [match({ pairs: [["el desayuno", "a las ocho de la mañana"], ["la comida", "a las dos y media de la tarde"], ["la merienda", "a las seis de la tarde"], ["la cena", "a las nueve y media de la noche"]], explanation: "¡Muy bien! En España, la comida y la cena son tarde." })],
      ],
      vocab: [["tarde", "târziu", "late"]],
    },
    {
      key: "orden-comidas",
      title: "De la mañana a la noche",
      description: "Pon los dibujos en orden.",
      rows: [
        ["horario-merienda", "rutina-cenar", "rutina-desayunar", "rutina-comer"].map((n) => pic(n)),
        [sort({ items: ["rutina-desayunar", "rutina-comer", "horario-merienda", "rutina-cenar"], explanation: "El desayuno, la comida, la merienda y la cena. ¡Genial!" })],
      ],
    },
    {
      key: "abre-y-cierra",
      title: "Abre y cierra",
      description: "",
      slide: true,
      vocab: [["abre", "se deschide", "it opens"], ["cierra", "se închide", "it closes"], ["abierto / abierta", "deschis / deschisă", "open"], ["cerrado / cerrada", "închis / închisă", "closed"], ["de diez a dos", "de la zece la două", "from ten to two"]],
      rows: [[
        group([[pic("tienda-abierta")], ["### Está abierta\n**Abre** a las diez."]]),
        group([[pic("tienda-cerrada")], ["### Está cerrada\n**Cierra** a las dos."]]),
        group([[pic("horario-tienda")], ["### El horario\n**De** diez **a** dos y **de** cinco **a** ocho y media."]]),
      ]],
    },
    {
      key: "los-lugares",
      title: "Los lugares",
      description: "Mira el cartel. Después, toca la tarjeta.",
      vocab: [["la tienda", "magazinul", "shop"], ["el banco", "banca", "bank"], ["el restaurante", "restaurantul", "restaurant"], ["el museo", "muzeul", "museum"], ["la farmacia", "farmacia", "pharmacy"], ["el cartel", "afișul, panoul", "sign"]],
      rows: [
        [flip("tienda", "la tienda"), flip("banco", "el banco"), flip("restaurante", "el restaurante")],
        [flip("museo", "el museo"), flip("farmacia", "la farmacia: abierta 24 horas")],
      ],
    },
    {
      key: "lee-el-cartel",
      title: "Lee el cartel",
      description: "Mira el cartel y elige.",
      rows: [
        ...askRow([
          ["c1", [[pic("horario-banco")], ["¿A qué hora abre el banco?"]], ["a las ocho y media", "a las ocho", "a las dos"], [1, 0, 2], "8:30: abre a las ocho y media."],
          ["c2", [[pic("horario-museo")], ["¿A qué hora cierra el museo?"]], ["a las siete de la tarde", "a las diez de la mañana", "a las nueve de la noche"], [2, 1, 0], "19:00: cierra a las siete de la tarde."],
          ["c3", [[pic("horario-restaurante")], ["¿A qué hora abre por la noche?"]], ["a las ocho", "a las seis", "a las doce"], [2, 0, 1], "20:00: por la noche abre a las ocho."],
        ]),
      ],
    },
    {
      key: "abierto-o-cerrado",
      title: "Son las tres de la tarde",
      description: "¿Está abierto o cerrado? Mira los carteles.",
      rows: [
        [img("hora-3-00", "Un reloj: las tres")],
        [group([["### Abierto"]], { id: "g-abierto" }), group([["### Cerrado"]], { id: "g-cerrado" })],
        ["horario-tienda", "horario-restaurante", "horario-banco"].map((n) => pic(n)),
        ["horario-farmacia", "horario-museo"].map((n) => pic(n)),
        [classify({ categories: [["g-abierto", "horario-restaurante", "horario-farmacia", "horario-museo"], ["g-cerrado", "horario-tienda", "horario-banco"]], explanation: "A las tres (15:00), la tienda está cerrada y el banco también. ¡Pero el restaurante está abierto!" })],
      ],
    },
    {
      key: "de-a",
      title: "De… a…",
      description: "Mira el cartel y arrastra las horas.",
      rows: [
        [group([[pic("horario-banco")], [box("El banco abre…"), box("El banco cierra…")]]), group([[pic("horario-museo")], [box("El museo abre…"), box("El museo cierra…")]])],
        [group([["a las siete", "a las dos"].map((w) => word(w)), ["a las diez", "a las ocho y media"].map((w) => word(w))])],
        [drag({ items: ["a las siete", "a las dos", "a las diez", "a las ocho y media"], targets: [["El banco abre…", "a las ocho y media"], ["El banco cierra…", "a las dos"], ["El museo abre…", "a las diez"], ["El museo cierra…", "a las siete"]], explanation: "El banco: de ocho y media a dos. El museo: de diez a siete." })],
      ],
    },
    {
      key: "martin-en-madrid",
      title: "Martin en Madrid",
      description: "Mira los carteles. ¿Qué pasa?",
      vocab: [["¿Qué pasa?", "Ce se întâmplă?", "What is happening?"], ["Son las seis", "Este ora șase", "It is six o'clock"], ["temprano", "devreme", "early"]],
      rows: [
        ...askRow([
          ["m1", [[pic("horario-restaurante")], ["Son las 18:00. Martin va al restaurante a cenar."]], ["Está cerrado.", "Está abierto."], [1, 0], "Para cenar, el restaurante abre a las ocho. ¡Es muy temprano!"],
          ["m2", [[pic("horario-tienda")], ["Son las 18:00. Martin va a la tienda."]], ["Está abierta.", "Está cerrada."], [1, 0], "Por la tarde, la tienda abre de cinco a ocho y media."],
          ["m3", [[pic("horario-farmacia")], ["Son las 3:00 de la noche. Martin va a la farmacia."]], ["Está abierta.", "Está cerrada."], [0, 1], "Esta farmacia abre 24 horas, de día y de noche."],
        ]),
      ],
    },
    {
      key: "perdona-a-que-hora",
      title: "Perdona, ¿a qué hora abre?",
      description: "Pon las frases en orden.",
      rows: [
        [img("cosa-museo", "Un museo")],
        [slate("Abre a las diez de la mañana.")], [slate("Cierra a las siete de la tarde.")], [slate("Perdona, ¿a qué hora abre el museo?")], [slate("¡Muchas gracias!")], [slate("¿Y a qué hora cierra?")],
        [sort({ items: ["Perdona, ¿a qué hora abre el museo?", "Abre a las diez de la mañana.", "¿Y a qué hora cierra?", "Cierra a las siete de la tarde.", "¡Muchas gracias!"], explanation: "¡Perfecto! ¿A qué hora abre? ¿A qué hora cierra? Son frases muy buenas para viajar." })],
      ],
    },
    {
      key: "escribe-horario",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe lo que falta.",
      rows: [
        [["rutina-desayunar", "8:00 – el d _ _ _ _ _ _ _"], ["rutina-comer", "14:30 – la c _ _ _ _ _"], ["rutina-cenar", "21:30 – la c _ _ _"]].map(([k, l]) => group([[pic(k)], [box(l, { id: `w-${k}` })]])),
        [["tienda-abierta", "La tienda a _ _ _ a las diez."], ["tienda-cerrada", "La tienda c _ _ _ _ _ a las dos."], ["horario-farmacia", "La f _ _ _ _ _ _ _ abre 24 horas."]].map(([k, l]) => group([[pic(k)], [box(l, { id: `w-${k}` })]])),
        [blanks({ blanks: [["w-rutina-desayunar", "desayuno"], ["w-rutina-comer", "comida"], ["w-rutina-cenar", "cena"], ["w-tienda-abierta", "abre"], ["w-tienda-cerrada", "cierra"], ["w-horario-farmacia", "farmacia"]], explanation: "¡Muy bien! Abre ↔ cierra." })],
      ],
    },
    {
      key: "que-esta-mal-horarios",
      title: "¿Qué está mal?",
      description: "Mira los carteles.",
      rows: [
        [pic("horario-tienda"), pic("horario-banco"), pic("horario-museo")],
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["La tienda abre a las diez.", "El banco abre por la tarde.", "El museo cierra a las siete.", "La tienda abre a las tres.", "La cena es por la mañana."],
          errors: { "El banco abre por la tarde.": "El banco abre por la mañana.", "La tienda abre a las tres.": "La tienda abre a las cinco.", "La cena es por la mañana.": "La cena es por la noche." },
          explanation: "El banco cierra a las dos, la tienda abre a las diez y a las cinco, y la cena es por la noche.",
        })],
        [slate("La tienda abre a las diez.")], [slate("El banco abre por la tarde.")], [slate("El museo cierra a las siete.")], [slate("La tienda abre a las tres.")], [slate("La cena es por la mañana.")],
      ],
    },
  ],
};

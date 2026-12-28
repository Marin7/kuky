// A1 · Unidad 4 (Cada día lo mismo, pero diferente) · Lección 3: Las profesiones — Los nombres de las profesiones: ¿a qué te dedicas?
import { img, btn, box, group, card, question, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without the profession (it is the answer).
const ALT = {
  "trabajo-medico": "Un hombre con bata blanca y gafas; en la pared, una cruz roja",
  "trabajo-enfermera": "Una mujer con ropa verde y una jeringuilla",
  "trabajo-cocinero": "Un hombre con gorro blanco y una sartén",
  "trabajo-policia": "Un hombre con uniforme azul al lado de un semáforo",
  "trabajo-taxista": "Un hombre en un coche blanco con un cartel amarillo",
  "trabajo-dependienta": "Una mujer con ropa y una bolsa en la mesa",
  "trabajo-peluquera": "Una mujer con tijeras; delante, otra mujer con pelo largo",
  "trabajo-bombero": "Un hombre con casco amarillo delante de una casa con fuego",
  "trabajo-piloto": "Un hombre con gorra azul; detrás, el cielo y las nubes",
  "trabajo-recepcionista": "Una mujer con muchas llaves en la pared",
  "gente-camarero": "Un hombre con un café y un zumo",
  "rutina-trabajar-martin": "Martin en una mesa, con un ordenador",
  "pregunta-dedicas": "Paula delante de una pizarra",
  "trabajo-lugar-hospital": "Un edificio blanco con una cruz roja",
  "trabajo-lugar-restaurante": "Un edificio con un tenedor y un cuchillo",
  "trabajo-lugar-escuela": "Un edificio amarillo con un libro",
  "tienda-abierta": "Ropa detrás de una ventana y una mujer en la puerta",
  "cosa-hotel": "Un edificio con muchas ventanas",
  "cosa-avion": "Un avión en el cielo",
};
const pic = (name) => img(name, ALT[name]);
const word = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const flip = (name, label, back, color = "blue") => card({ img: name, alt: ALT[name], label }, back, { color });

// Framed questions side by side; the first answer is the correct one, `show` is the order on the page.
const askRow = (list) => [
  list.map(([key, head, answers, show]) => group([...head, ...show.map((i) => [word(answers[i], { id: `${key}-${i}` })])])),
  list.map(([key, , , show, why]) => question({ answers: show.map((i) => `${key}-${i}`), correct: `${key}-0`, explanation: why })),
];

export default {
  lesson: "766af7b0-6829-4ad0-bdad-61b38cef61d1",
  pages: [
    {
      key: "a-que-te-dedicas",
      title: "¿A qué te dedicas?",
      description: "",
      slide: true,
      vocab: [["la profesión / las profesiones", "profesia / profesiile", "profession / professions"], ["¿A qué te dedicas?", "Cu ce te ocupi?", "What do you do for a living?"], ["¿A qué se dedica?", "Cu ce se ocupă?", "What does he / she do for a living?"], ["Soy profesora", "Sunt profesoară", "I am a teacher"]],
      rows: [[
        group([[pic("pregunta-dedicas")], ["### Paula\nSoy **profesora**."]]),
        group([[pic("rutina-trabajar-martin")], ["### Martin\nSoy **informático**."]]),
        group([[pic("gente-camarero")], ["### Luis\nSoy **camarero**."]]),
      ]],
    },
    {
      key: "profesiones-1",
      title: "Las profesiones (1)",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["el médico / la médica", "medicul / doctorița", "doctor"], ["el enfermero / la enfermera", "asistentul medical / asistenta medicală", "nurse"], ["el cocinero / la cocinera", "bucătarul / bucătăreasa", "cook"],
        ["el policía / la policía", "polițistul / polițista", "police officer"], ["el taxista / la taxista", "șoferul / șoferița de taxi", "taxi driver"], ["el dependiente / la dependienta", "vânzătorul / vânzătoarea", "shop assistant"],
      ],
      rows: [
        [flip("trabajo-medico", "Soy…", "médico"), flip("trabajo-enfermera", "Soy…", "enfermera"), flip("trabajo-cocinero", "Soy…", "cocinero")],
        [flip("trabajo-policia", "Soy…", "policía"), flip("trabajo-taxista", "Soy…", "taxista"), flip("trabajo-dependienta", "Soy…", "dependienta")],
      ],
    },
    {
      key: "profesiones-2",
      title: "Las profesiones (2)",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [
        ["el peluquero / la peluquera", "coaforul / coafeza", "hairdresser"], ["el bombero / la bombera", "pompierul / femeia pompier", "firefighter"], ["el piloto / la piloto", "pilotul / femeia pilot", "pilot"],
        ["el recepcionista / la recepcionista", "recepționerul / recepționera", "receptionist"], ["el camarero / la camarera", "chelnerul / chelnerița", "waiter / waitress"], ["el informático / la informática", "informaticianul / informaticiana", "IT specialist"],
      ],
      rows: [
        [flip("trabajo-peluquera", "Soy…", "peluquera", "green"), flip("trabajo-bombero", "Soy…", "bombero", "green"), flip("trabajo-piloto", "Soy…", "piloto", "green")],
        [flip("trabajo-recepcionista", "Soy…", "recepcionista", "green"), flip("gente-camarero", "Soy…", "camarero", "green"), flip("rutina-trabajar-martin", "Soy…", "informático", "green")],
      ],
    },
    {
      key: "une-profesion",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        ["trabajo-piloto", "trabajo-cocinero", "trabajo-enfermera", "trabajo-policia"].map(pic),
        ["trabajo-dependienta", "trabajo-bombero", "trabajo-recepcionista", "trabajo-taxista"].map(pic),
        ["la enfermera", "el taxista", "el piloto", "la dependienta"].map((w) => word(w)),
        ["el bombero", "el cocinero", "la recepcionista", "el policía"].map((w) => word(w)),
        [match({
          pairs: [["trabajo-piloto", "el piloto"], ["trabajo-cocinero", "el cocinero"], ["trabajo-enfermera", "la enfermera"], ["trabajo-policia", "el policía"], ["trabajo-dependienta", "la dependienta"], ["trabajo-bombero", "el bombero"], ["trabajo-recepcionista", "la recepcionista"], ["trabajo-taxista", "el taxista"]],
          explanation: "¡Muy bien! Ya conoces ocho profesiones.",
        })],
      ],
    },
    {
      key: "a-que-se-dedica",
      title: "¿A qué se dedica?",
      description: "Mira el dibujo y elige.",
      rows: [
        ...askRow([
          ["q1", [[pic("trabajo-medico")], ["Pablo es…"]], ["médico", "bombero", "camarero"], [1, 0, 2], "Pablo tiene bata blanca: es médico."],
          ["q2", [[pic("trabajo-peluquera")], ["Eva es…"]], ["peluquera", "cocinera", "médica"], [2, 1, 0], "Eva tiene tijeras: es peluquera."],
          ["q3", [[pic("rutina-trabajar-martin")], ["Martin es…"]], ["informático", "policía", "piloto"], [0, 2, 1], "Martin trabaja con el ordenador: es informático."],
        ]),
      ],
    },
    {
      key: "el-y-ella",
      title: "Él y ella",
      description: "",
      slide: true,
      vocab: [["cambia", "se schimbă", "it changes"], ["no cambia", "nu se schimbă", "it does not change"]],
      rows: [[
        group([["### -o → -a\nel cociner**o**\nla cociner**a**\nel médic**o**\nla médic**a**"]]),
        group([["### -or → -ora\nel profes**or**\nla profes**ora**"]]),
        group([["### No cambia\n**el** / **la** taxista\n**el** / **la** policía\n**el** / **la** piloto"]]),
      ]],
    },
    {
      key: "cambia-o-no",
      title: "¿Cambia o no cambia?",
      description: "Pon cada palabra en su grupo.",
      rows: [
        [group([["### Cambia\nél -o, ella -a"]], { id: "g-si" }), group([["### No cambia\nel… / la…"]], { id: "g-no" })],
        ["taxista", "camarero", "policía", "bombero"].map((w) => word(w)),
        ["enfermero", "recepcionista", "peluquero", "piloto"].map((w) => word(w)),
        [classify({ categories: [["g-si", "camarero", "bombero", "enfermero", "peluquero"], ["g-no", "taxista", "policía", "recepcionista", "piloto"]], explanation: "¡Atención con «piloto»! Termina en -o, pero no cambia: el piloto, la piloto." })],
      ],
    },
    {
      key: "ella-es",
      title: "Él es… Ella es…",
      description: "Escribe la profesión para ella.",
      rows: [
        [box("Él es cocinero. Ella es…"), box("Él es médico. Ella es…"), box("Él es profesor. Ella es…")],
        [box("Él es taxista. Ella es…"), box("Él es camarero. Ella es…"), box("Él es policía. Ella es…")],
        [blanks({
          blanks: [["Él es cocinero. Ella es…", "cocinera"], ["Él es médico. Ella es…", "médica"], ["Él es profesor. Ella es…", "profesora"], ["Él es taxista. Ella es…", "taxista"], ["Él es camarero. Ella es…", "camarera"], ["Él es policía. Ella es…", "policía"]],
          explanation: "¡Genial! Cocinera, médica, profesora y camarera; pero taxista y policía no cambian.",
        })],
      ],
    },
    {
      key: "lugares",
      title: "¿Dónde trabajas?",
      description: "Mira el dibujo. Después, toca la tarjeta.",
      vocab: [["el hospital", "spitalul", "hospital"], ["el restaurante", "restaurantul", "restaurant"], ["la escuela", "școala", "school"], ["la tienda", "magazinul", "shop"], ["el hotel", "hotelul", "hotel"], ["el avión", "avionul", "plane"], ["trabajo en…", "lucrez la / în…", "I work in…"]],
      rows: [
        [flip("trabajo-lugar-hospital", "Trabajo en…", "el hospital", "amber"), flip("trabajo-lugar-restaurante", "Trabajo en…", "el restaurante", "amber"), flip("trabajo-lugar-escuela", "Trabajo en…", "la escuela", "amber")],
        [flip("tienda-abierta", "Trabajo en…", "la tienda", "amber"), flip("cosa-hotel", "Trabajo en…", "el hotel", "amber"), flip("cosa-avion", "Trabajo en…", "el avión", "amber")],
      ],
    },
    {
      key: "donde-trabaja",
      title: "¿Dónde trabaja?",
      description: "Arrastra el lugar a su frase.",
      rows: [
        [group([[pic("trabajo-cocinero")], [box("El cocinero trabaja en…")]]), group([[pic("trabajo-enfermera")], [box("La enfermera trabaja en…")]]), group([[pic("trabajo-recepcionista")], [box("La recepcionista trabaja en…")]])],
        [group([[pic("trabajo-piloto")], [box("El piloto trabaja en…")]]), group([[pic("trabajo-dependienta")], [box("La dependienta trabaja en…")]]), group([[pic("pregunta-dedicas")], [box("Paula trabaja en…")]])],
        [group([["la tienda", "el restaurante", "la escuela"].map((w) => word(w)), ["el hospital", "el avión", "el hotel"].map((w) => word(w))])],
        [drag({
          items: ["la tienda", "el restaurante", "la escuela", "el hospital", "el avión", "el hotel"],
          targets: [["El cocinero trabaja en…", "el restaurante"], ["La enfermera trabaja en…", "el hospital"], ["La recepcionista trabaja en…", "el hotel"], ["El piloto trabaja en…", "el avión"], ["La dependienta trabaja en…", "la tienda"], ["Paula trabaja en…", "la escuela"]],
          explanation: "¡Perfecto! Yo trabajo en…, él trabaja en…, ella trabaja en…",
        })],
      ],
    },
    {
      key: "quien-habla",
      title: "¿Quién habla?",
      description: "Lee y elige el dibujo.",
      vocab: [["Tengo muchas llaves", "Am multe chei", "I have a lot of keys"], ["la gente", "oamenii", "people"]],
      rows: [
        [question({ prompt: "«Trabajo en el hotel. Tengo muchas llaves.»", answers: ["trabajo-recepcionista", "trabajo-taxista", "trabajo-medico"], correct: "trabajo-recepcionista", explanation: "Las llaves son de las habitaciones: es la recepcionista." })],
        [pic("trabajo-taxista"), pic("trabajo-recepcionista"), pic("trabajo-medico")],
        [question({ prompt: "«No trabajo en casa. Viajo mucho y trabajo en el avión.»", answers: ["trabajo-policia", "trabajo-cocinero", "trabajo-piloto"], correct: "trabajo-piloto", explanation: "Trabaja en el avión: es el piloto." })],
        [pic("trabajo-policia"), pic("trabajo-cocinero"), pic("trabajo-piloto")],
      ],
    },
    {
      key: "en-el-tren",
      title: "En el tren",
      description: "Pon las frases en orden.",
      vocab: [["¿Y tú?", "Dar tu?", "And you?"]],
      rows: [
        [img("tren-charla", "Dos personas hablan en el tren")],
        [slate("¡Hola! ¿A qué te dedicas?")], [slate("Trabajo en el hospital. ¡Adiós!")], [slate("Soy enfermera. ¿Y tú?")], [slate("¡Buen viaje!")], [slate("Soy piloto. ¿Y dónde trabajas?")],
        [sort({ items: ["¡Hola! ¿A qué te dedicas?", "Soy enfermera. ¿Y tú?", "Soy piloto. ¿Y dónde trabajas?", "Trabajo en el hospital. ¡Adiós!", "¡Buen viaje!"], explanation: "¡Muy bien! Pregunta, respuesta y «¿Y tú?». ¿Y tú? ¿A qué te dedicas?" })],
      ],
    },
    {
      key: "escribe-profesion",
      title: "Escribe la profesión",
      description: "Mira el dibujo y escribe la palabra.",
      rows: [
        [["trabajo-bombero", "b _ _ _ _ _ _"], ["trabajo-cocinero", "c _ _ _ _ _ _ _"], ["trabajo-medico", "m _ _ _ _ _"]].map(([p, l]) => group([[pic(p)], [box(l, { id: `w-${p}` })]])),
        [["trabajo-piloto", "p _ _ _ _ _"], ["trabajo-taxista", "t _ _ _ _ _ _"], ["trabajo-peluquera", "p _ _ _ _ _ _ _ _"]].map(([p, l]) => group([[pic(p)], [box(l, { id: `w-${p}` })]])),
        [blanks({ blanks: [["w-trabajo-bombero", "bombero"], ["w-trabajo-cocinero", "cocinero"], ["w-trabajo-medico", "médico"], ["w-trabajo-piloto", "piloto"], ["w-trabajo-taxista", "taxista"], ["w-trabajo-peluquera", "peluquera"]], explanation: "¡Perfecto! «Médico» tiene acento en la e." })],
      ],
    },
    {
      key: "que-esta-mal-profesiones",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("trabajo-dependienta"), pic("trabajo-taxista"), pic("trabajo-enfermera")],
        [findErrors({
          prompt: "Toca las tres frases que están mal.",
          items: ["Ana es dependienta.", "Luis es taxisto.", "Eva es enfermero.", "El cocinero trabaja en el restaurante.", "El piloto trabaja en el hospital."],
          errors: { "Luis es taxisto.": "Luis es taxista.", "Eva es enfermero.": "Eva es enfermera.", "El piloto trabaja en el hospital.": "El piloto trabaja en el avión." },
          explanation: "«Taxista» no cambia, Eva es enfermera y el piloto trabaja en el avión.",
        })],
        [slate("Ana es dependienta.")], [slate("Luis es taxisto.")], [slate("Eva es enfermero.")], [slate("El cocinero trabaja en el restaurante.")], [slate("El piloto trabaja en el hospital.")],
      ],
    },
  ],
};

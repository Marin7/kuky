// A1 · Unidad 3 (Soy bueno y fuerte) · Lección 3: La hora — Preguntar y decir la hora: en punto, y cuarto, y media, menos cuarto.
import { img, btn, box, group, card, choice, question, drag, match, sort, classify, blanks, findErrors } from "../lib/blocks.mjs";

// hora-<h>-<mm> = clock with hands. The alt text says where the hands are, never the time in words.
const clock = (t, caption) => {
  const [h, m] = t.split(":").map(Number), long = m / 5 || 12, next = (h % 12) + 1;
  const short = m === 0 ? `en el ${h}` : `entre el ${h} y el ${next}`;
  return img(`hora-${h}-${t.split(":")[1]}`, `Un reloj. Aguja corta: ${short}. Aguja larga: en el ${long}`, caption ? { caption } : undefined);
};
const digital = (t) => img(`digital-${t.replace(":", "-")}`, `Un reloj digital: ${t}`);
const minutes = (x, long, back, color) => card({ img: `minutos-${x}`, alt: `Un reloj. Aguja larga: en el ${long}` }, back, { color });
const word = (w, o) => btn(w, { color: "blue", ...o });
const told = (t, text) => group([[clock(t)], [text]]);
const REPLY = { color: "slate", size: "LARGE" };

export default {
  lesson: "4d84d186-1add-490c-a9b7-2af352f20c83",
  pages: [
    {
      key: "que-hora-es",
      title: "¿Qué hora es?",
      description: "",
      slide: true,
      vocab: [
        ["la hora", "ora", "hour, time"], ["el reloj", "ceasul", "clock, watch"], ["¿Qué hora es?", "Cât e ceasul?", "What time is it?"],
        ["Es la una", "Este ora unu", "It's one o'clock"], ["Son las dos", "Este ora două", "It's two o'clock"],
      ],
      rows: [
        [told("1:00", "### **Es la** una"), told("2:00", "### **Son las** dos"), told("10:00", "### **Son las** diez")],
        ["**Es la** → 1\n**Son las** → 2, 3, 4… 12"],
      ],
    },
    {
      key: "y-o-menos",
      title: "¿Y o menos?",
      description: "",
      slide: true,
      vocab: [
        ["en punto", "fix", "o'clock, exactly"], ["y cuarto", "și un sfert", "quarter past"], ["y media", "și jumătate", "half past"],
        ["menos cuarto", "fără un sfert", "quarter to"], ["menos", "fără; minus", "to; minus"],
      ],
      rows: [
        [
          img("reloj-y-menos", "Un reloj en dos colores: verde para «y», naranja para «menos». Arriba, «en punto»; abajo, «media»; a los lados, «cuarto»"),
          group([
            [clock("3:00"), clock("3:15")],
            ["Son las tres **en punto**", "Son las tres **y cuarto**"],
            [clock("3:30"), clock("3:45")],
            ["Son las tres **y media**", "Son las cuatro **menos cuarto**"],
          ]),
        ],
      ],
    },
    {
      key: "los-minutos",
      title: "Los minutos",
      description: "Mira el reloj, di los minutos y toca la tarjeta.",
      vocab: [["el minuto", "minutul", "minute"], ["y diez", "și zece", "ten past"], ["menos diez", "fără zece", "ten to"]],
      rows: [
        [minutes("y-cinco", 1, "y cinco", "green"), minutes("y-diez", 2, "y diez", "green"), minutes("y-cuarto", 3, "y cuarto", "green"), minutes("y-veinte", 4, "y veinte", "green")],
        [minutes("menos-cinco", 11, "menos cinco", "amber"), minutes("menos-diez", 10, "menos diez", "amber"), minutes("menos-cuarto", 9, "menos cuarto", "amber"), minutes("menos-veinte", 8, "menos veinte", "amber")],
      ],
    },
    {
      key: "es-o-son",
      title: "¿Es la o son las?",
      description: "Mira los relojes y pon cada uno en su grupo.",
      rows: [
        [group([["### Es la…"]], { id: "g-es" }), group([["### Son las…"]], { id: "g-son" })],
        [clock("5:00"), clock("1:15"), clock("10:30"), clock("1:00")],
        [clock("12:45"), clock("12:00"), clock("1:30"), clock("2:00")],
        [
          classify({
            prompt: "¿«Es la» o «son las»?",
            categories: [["g-es", "hora-1-15", "hora-1-00", "hora-12-45", "hora-1-30"], ["g-son", "hora-5-00", "hora-10-30", "hora-12-00", "hora-2-00"]],
            explanation: "¡Muy bien! Solo decimos «es la» con «una»: es la una y cuarto, es la una menos cuarto.",
          }),
        ],
      ],
    },
    {
      key: "une-reloj",
      title: "Une el reloj y la hora",
      description: "Haz clic en un reloj y después en su hora.",
      rows: [
        [clock("4:00"), clock("6:30"), clock("9:15")],
        [clock("7:45"), clock("11:10"), clock("8:50")],
        [word("Son las nueve menos diez"), word("Son las cuatro en punto"), word("Son las once y diez")],
        [word("Son las nueve y cuarto"), word("Son las ocho menos cuarto"), word("Son las seis y media")],
        [
          match({
            pairs: [
              ["hora-4-00", "Son las cuatro en punto"], ["hora-6-30", "Son las seis y media"], ["hora-9-15", "Son las nueve y cuarto"],
              ["hora-7-45", "Son las ocho menos cuarto"], ["hora-11-10", "Son las once y diez"], ["hora-8-50", "Son las nueve menos diez"],
            ],
            explanation: "¡Genial! Con «menos» decimos la hora siguiente: 7:45 son las ocho menos cuarto.",
          }),
        ],
      ],
      vocab: [["siguiente", "următor / următoare", "next"]],
    },
    {
      key: "mira-el-reloj",
      title: "Mira el reloj",
      description: "¿Qué hora es? Elige la respuesta correcta.",
      rows: [
        [
          group([[clock("5:15")], [word("Son las tres y cinco")], [word("Son las cinco y cuarto")], [word("Son las cinco y cuatro")]]),
          group([[clock("12:30")], [word("Son las doce y media")], [word("Son las seis y doce")], [word("Es la una y media")]]),
          group([[clock("1:50")], [word("Es la una menos diez")], [word("Son las dos y diez")], [word("Son las dos menos diez")]]),
        ],
        [
          question({ answers: ["Son las tres y cinco", "Son las cinco y cuarto", "Son las cinco y cuatro"], correct: "Son las cinco y cuarto", explanation: "La aguja larga está en el 3: «y cuarto». ¡Atención! «Cuatro» es el número 4." }),
          question({ answers: ["Son las doce y media", "Son las seis y doce", "Es la una y media"], correct: "Son las doce y media", explanation: "La aguja larga está en el 6: «y media»." }),
          question({ answers: ["Es la una menos diez", "Son las dos y diez", "Son las dos menos diez"], correct: "Son las dos menos diez", explanation: "La aguja larga está en el 10: «menos diez». La hora siguiente es las dos." }),
        ],
      ],
      vocab: [["la aguja corta", "acul scurt", "short hand"], ["la aguja larga", "acul lung", "long hand"]],
    },
    {
      key: "reloj-digital",
      title: "El reloj digital",
      description: "Arrastra cada hora a su reloj. Hay dos frases de más.",
      vocab: [["de más", "în plus", "extra"], ["la frase", "propoziția", "sentence"]],
      rows: [
        ...[["7:15", "2:30", "12:55"], ["4:20", "10:40", "8:05"]].map((row) => row.map((t) => group([[digital(t)], [box("", { id: `d-${t}` })]]))),
        [group([
          [word("Son las cuatro y veinte"), word("Son las siete y cuarto"), word("Son las diez menos veinte"), word("Es la una menos cinco")],
          [word("Son las ocho y cinco"), word("Son las once menos veinte"), word("Son las dos y media"), word("Son las siete menos cuarto")],
        ])],
        [
          drag({
            items: [
              "Son las cuatro y veinte", "Son las siete y cuarto", "Son las diez menos veinte", "Es la una menos cinco",
              "Son las ocho y cinco", "Son las once menos veinte", "Son las dos y media", "Son las siete menos cuarto",
            ],
            targets: [
              ["d-7:15", "Son las siete y cuarto"], ["d-2:30", "Son las dos y media"], ["d-12:55", "Es la una menos cinco"],
              ["d-4:20", "Son las cuatro y veinte"], ["d-10:40", "Son las once menos veinte"], ["d-8:05", "Son las ocho y cinco"],
            ],
            explanation: "¡Perfecto! Hasta el minuto 30 usamos «y». Después usamos «menos» y la hora siguiente.",
          }),
        ],
      ],
    },
    {
      key: "manana-tarde-noche",
      title: "¿De la mañana, de la tarde o de la noche?",
      description: "Mira los dibujos y pon cada hora en su grupo.",
      vocab: [
        ["de la mañana", "dimineața", "in the morning"], ["de la tarde", "după-amiaza", "in the afternoon"], ["de la noche", "seara, noaptea", "in the evening, at night"],
      ],
      rows: [
        [
          group([["### De la mañana"], [img("reloj-9", "Son las 9:00. Paula y Martin toman café en la cocina; por la ventana sale el sol")], ["9:00 → las nueve **de la mañana**"]], { id: "g-manana" }),
          group([["### De la tarde"], [img("reloj-17", "Son las 17:00. Paula saluda a sus alumnos en clase")], ["17:00 → las cinco **de la tarde**"]], { id: "g-tarde" }),
          group([["### De la noche"], [img("reloj-22", "Son las 22:00. Paula y Martin duermen; Chica, la gata, habla")], ["22:00 → las diez **de la noche**"]], { id: "g-noche" }),
        ],
        [word("16:00"), word("7:30"), word("23:00")],
        [word("10:15"), word("22:30"), word("18:30")],
        [
          classify({
            prompt: "¿Mañana, tarde o noche?",
            categories: [["g-manana", "7:30", "10:15"], ["g-tarde", "16:00", "18:30"], ["g-noche", "23:00", "22:30"]],
            explanation: "¡Muy bien! 16:00 son las cuatro de la tarde y 23:00 son las once de la noche.",
          }),
        ],
      ],
    },
    {
      key: "a-que-hora",
      title: "¿A qué hora sale el tren?",
      description: "Mira el panel y elige la respuesta.",
      vocab: [
        ["¿A qué hora…?", "La ce oră…?", "What time…?"], ["a la una / a las dos", "la ora unu / la ora două", "at one / at two"],
        ["sale", "pleacă", "leaves"], ["el tren", "trenul", "train"], ["el panel", "panoul", "board"],
      ],
      rows: [
        [img("panel-trenes", "Panel de trenes: Madrid 9:15, Sevilla 13:00, Valencia 17:30, Bilbao 20:45"), "### ¿Qué hora es?\n**Son las** nueve.\n### ¿A qué hora sale el tren?\n**A las** nueve."],
        ...choice("¿A qué hora sale el tren a Madrid?", ["A las nueve menos cuarto", "*A las nueve y cuarto", "A las nueve y media"], "9:15 → a las nueve y cuarto."),
        ...choice("¿A qué hora sale el tren a Sevilla?", ["*A la una", "A las tres", "Es la una"], "13:00 → a la una. Con «¿A qué hora…?» respondemos «A la…» o «A las…»."),
        ...choice("¿A qué hora sale el tren a Valencia?", ["A las siete y media", "A las seis y media", "*A las cinco y media"], "17:30 → a las cinco y media de la tarde."),
        ...choice("¿A qué hora sale el tren a Bilbao?", ["*A las nueve menos cuarto", "A las ocho y cuarto", "A las diez menos cuarto"], "20:45 → a las nueve menos cuarto de la noche."),
      ],
    },
    {
      key: "en-la-estacion",
      title: "En la estación",
      description: "Martin está en la estación. Pon la conversación en orden.",
      vocab: [["la estación", "gara", "station"], ["Perdona", "Scuză-mă", "Excuse me"], ["¡Buen viaje!", "Drum bun!", "Have a good trip!"]],
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), clock("4:00"), img("panel-trenes", "Panel de trenes: Madrid 9:15, Sevilla 13:00, Valencia 17:30, Bilbao 20:45")],
        [btn("— ¡Hola! Perdona, ¿qué hora es?", REPLY)],
        [btn("— Son las cuatro en punto.", REPLY)],
        [btn("— Gracias. ¿A qué hora sale el tren?", REPLY)],
        [btn("— ¿A Valencia? A las cinco y media.", REPLY)],
        [btn("— ¡Muchas gracias! ¡Adiós!", REPLY)],
        [btn("— ¡Adiós! ¡Buen viaje!", REPLY)],
        [
          sort({
            items: ["— ¡Hola! Perdona, ¿qué hora es?", "— Son las cuatro en punto.", "— Gracias. ¿A qué hora sale el tren?", "— ¿A Valencia? A las cinco y media.", "— ¡Muchas gracias! ¡Adiós!", "— ¡Adiós! ¡Buen viaje!"],
            explanation: "¡Buen viaje, Martin! «¿Qué hora es?» → «Son las…». «¿A qué hora…?» → «A las…».",
          }),
        ],
      ],
    },
    {
      key: "escribe-la-hora",
      title: "Escribe la hora",
      description: "Mira el reloj y escribe la palabra que falta.",
      rows: [
        ...[
          [["2:15", "Son las dos y ___"], ["6:00", "Son las ___ en punto"], ["9:30", "Son las nueve y ___"]],
          [["10:50", "Son las once ___ diez"], ["1:20", "Es la ___ y veinte"], ["4:55", "Son las ___ menos cinco"]],
        ].map((row) => row.map(([t, label]) => group([[clock(t)], [box(label)]]))),
        [
          blanks({
            blanks: [
              ["Son las dos y ___", "cuarto"], ["Son las ___ en punto", "seis"], ["Son las nueve y ___", "media"],
              ["Son las once ___ diez", "menos"], ["Es la ___ y veinte", "una"], ["Son las ___ menos cinco", "cinco"],
            ],
            explanation: "¡Perfecto! Ya sabes decir la hora en español.",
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
            prompt: "Toca las tres frases que están mal.",
            items: ["Es la una", "Es las dos", "Son las tres y cinco", "Son las ocho y medio", "Son las once en punto", "Son la una y diez", "Son las seis menos cuarto", "Son las doce y cuarto"],
            errors: { "Es las dos": "Son las dos", "Son las ocho y medio": "Son las ocho y media", "Son la una y diez": "Es la una y diez" },
            explanation: "Es la una, pero son las dos. Y siempre decimos «y media».",
          }),
        ],
        ["Es la una", "Es las dos", "Son las tres y cinco", "Son las ocho y medio"].map((w) => btn(w, REPLY)),
        ["Son las once en punto", "Son la una y diez", "Son las seis menos cuarto", "Son las doce y cuarto"].map((w) => btn(w, REPLY)),
      ],
    },
  ],
};

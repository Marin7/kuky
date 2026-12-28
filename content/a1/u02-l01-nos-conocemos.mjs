// A1 · Unidad 2 (Mi casa es tu casa) · Lección 1: Nos conocemos — Preguntas y respuestas básicas para conocer a alguien.
import { img, btn, box, group, choice, drag, match, sort, blanks, findErrors } from "../lib/blocks.mjs";

export default {
  lesson: "73f340e8-b6dd-437c-b0b8-005b00633120",
  pages: [
    {
      id: "e751a831-db2a-4afe-920a-4b7d27d29839",
      title: "Preguntas para conocerse",
      description: "Las preguntas más útiles para conocer a alguien, con sus respuestas.",
      vocab: [
        ["¿Cómo te llamas?", "Cum te numești?", "What is your name?"],
        ["¿Qué tal?", "Ce mai faci?", "How is it going?"],
        ["¿Cómo estás?", "Cum ești?", "How are you?"],
        ["Bien, gracias", "Bine, mulțumesc", "Fine, thank you"],
        ["¿Cuántos años tienes?", "Câți ani ai?", "How old are you?"],
        ["¿A qué te dedicas?", "Cu ce te ocupi?", "What do you do?"],
        ["¿De dónde eres?", "De unde ești?", "Where are you from?"],
        ["¿Dónde vives?", "Unde locuiești?", "Where do you live?"],
      ],
      rows: [
        [
          group([[img("pregunta-llamas", "Paula saluda con la mano; al lado, una etiqueta roja que dice «Hola, me llamo Paula»")], ["### ¿Cómo te llamas?\n— **Me llamo** Paula.\n— **Soy** Paula."]]),
          group([[img("pregunta-quetal", "Paula sonríe y dice «¡Bien, gracias!»; al lado, una cara contenta marcada, una cara normal y una cara triste")], ["### ¿Qué tal? · ¿Cómo estás?\n— **Bien, gracias.** ¿Y tú?"]]),
          group([[img("pregunta-anos", "Una tarta de cumpleaños con las velas 3 y 1, y globos de colores")], ["### ¿Cuántos años tienes?\n— **Tengo** 31 **años**."]]),
        ],
        [
          group([[img("pregunta-dedicas", "Paula, la profesora, delante de una pizarra; al lado, unos libros")], ["### ¿A qué te dedicas?\n— **Soy** profesora.\n— **Soy** estudiante."]]),
          group([[img("pregunta-dondeeres", "Un globo terráqueo con una marca roja sobre Europa y un pasaporte")], ["### ¿De dónde eres?\n— **Soy de** Rumania."]]),
          group([[img("pregunta-vives", "Una calle con casas y una marca roja de mapa sobre una de ellas")], ["### ¿Dónde vives?\n— **Vivo en** Bucarest."]]),
        ],
      ],
    },
    {
      key: "palabra-pregunta",
      title: "La palabra que falta",
      description: "Arrastra la palabra a su pregunta.",
      slide: true,
      rows: [
        [group([[btn("Cómo"), btn("Cuántos"), btn("Dónde"), btn("De dónde"), btn("A qué"), btn("Qué")]])],
        [box("¿___ te llamas?"), box("¿___ años tienes?"), box("¿___ vives?")],
        [box("¿___ eres?"), box("¿___ te dedicas?"), box("¿___ tal?")],
        [
          drag({ items: ["Cómo", "Cuántos", "Dónde", "De dónde", "A qué", "Qué"], targets: [["¿___ te llamas?", "Cómo"], ["¿___ años tienes?", "Cuántos"], ["¿___ vives?", "Dónde"], ["¿___ eres?", "De dónde"], ["¿___ te dedicas?", "A qué"], ["¿___ tal?", "Qué"]], explanation: "¡Muy bien! En español, las preguntas empiezan con «¿» y terminan con «?»." }),
        ],
      ],
    },
    {
      key: "martin-responde",
      title: "Martin responde",
      description: "Une cada pregunta con la respuesta de Martin.",
      vocab: [["informático", "informatician", "IT specialist"]],
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), "### Martin\n32 años · Rumanía · Bucarest · informático"],
        [btn("¿Cómo te llamas?"), btn("¿Cuántos años tienes?"), btn("¿A qué te dedicas?")],
        [btn("¿De dónde eres?"), btn("¿Dónde vives?"), btn("¿Qué tal?")],
        [btn("Vivo en Bucarest.", { color: "green" }), btn("Me llamo Martin.", { color: "green" }), btn("Bien, gracias.", { color: "green" })],
        [btn("Soy informático.", { color: "green" }), btn("Tengo 32 años.", { color: "green" }), btn("Soy de Rumanía.", { color: "green" })],
        [
          match({ pairs: [["¿Cómo te llamas?", "Me llamo Martin."], ["¿Cuántos años tienes?", "Tengo 32 años."], ["¿A qué te dedicas?", "Soy informático."], ["¿De dónde eres?", "Soy de Rumanía."], ["¿Dónde vives?", "Vivo en Bucarest."], ["¿Qué tal?", "Bien, gracias."]], explanation: "¡Perfecto! Ya sabes todo sobre Martin." }),
        ],
      ],
    },
    {
      key: "tengo-soy-vivo",
      title: "¿Tengo, soy o vivo?",
      description: "Elige la respuesta correcta.",
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe")],
        ...choice("¿Cuántos años tienes?", ["Soy 32 años.", "*Tengo 32 años."], "Para la edad decimos «tengo… años»."),
        ...choice("¿Dónde vives?", ["*Vivo en Bucarest.", "Soy en Bucarest."], "A «¿Dónde vives?» respondemos con «Vivo en…»."),
        ...choice("¿De dónde eres?", ["Soy Rumanía.", "*Soy de Rumanía."], "Para el país decimos «Soy de…»."),
      ],
    },
    {
      key: "conversacion",
      title: "Una conversación",
      description: "Paula y Martin se conocen. Pon la conversación en orden.",
      rows: [
        [img("hola-q", "Paula y Martin se saludan con la mano")],
        [btn("— Bien, gracias. ¿A qué te dedicas?")],
        [btn("— Me llamo Martin. ¿Y tú?")],
        [btn("— Soy informático.")],
        [btn("— ¡Hola! ¿Cómo te llamas?")],
        [btn("— Soy profesora. ¿Y tú?")],
        [btn("— Me llamo Paula. ¿Qué tal?")],
        [
          sort({ items: ["— ¡Hola! ¿Cómo te llamas?", "— Me llamo Martin. ¿Y tú?", "— Me llamo Paula. ¿Qué tal?", "— Bien, gracias. ¿A qué te dedicas?", "— Soy profesora. ¿Y tú?", "— Soy informático."], explanation: "¡Muy bien! Con «¿Y tú?» devolvemos la pregunta." }),
        ],
      ],
    },
    {
      key: "completa-martin",
      title: "Martin se presenta",
      description: "Escribe la palabra que falta.",
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), group([[box("Me ___ Martin.")], [box("___ 32 años.")], [box("Soy ___ Rumanía.")], [box("___ en Bucarest.")]])],
        [
          blanks({ blanks: [["Me ___ Martin.", "llamo"], ["___ 32 años.", "Tengo"], ["Soy ___ Rumanía.", "de"], ["___ en Bucarest.", "Vivo"]], explanation: "¡Genial! Me llamo, tengo, soy de, vivo en: ya puedes presentarte." }),
        ],
      ],
    },
    {
      key: "errores-martin",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [img("martin", "Martin, un chico con barba que sonríe"), "### Martin dice:\n¿Qué está mal?"],
        [
          findErrors({ prompt: "Toca las dos palabras que están mal.", items: ["Me", "llamo", "Martin.", "Soy", "32", "años.", "Vivo", "de", "Bucarest."], errors: { "Soy": "Tengo", "de": "en" }, explanation: "Para la edad decimos «tengo», y para la ciudad, «vivo en»." }),
        ],
        [btn("Me", { color: "slate", size: "LARGE" }), btn("llamo", { color: "slate", size: "LARGE" }), btn("Martin.", { color: "slate", size: "LARGE" })],
        [btn("Soy", { color: "slate", size: "LARGE" }), btn("32", { color: "slate", size: "LARGE" }), btn("años.", { color: "slate", size: "LARGE" })],
        [btn("Vivo", { color: "slate", size: "LARGE" }), btn("de", { color: "slate", size: "LARGE" }), btn("Bucarest.", { color: "slate", size: "LARGE" })],
      ],
    },
  ],
};

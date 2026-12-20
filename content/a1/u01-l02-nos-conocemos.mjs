// A1 · Unidad 1 (Saludos y presentaciones) · Lección 2: Nos conocemos — Preguntas y respuestas básicas para conocer a alguien.
import { img, group } from "../lib/blocks.mjs";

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
  ],
};

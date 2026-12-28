// A1 · Unidad 6 (Mi vida, mi ciudad) · Lección 1: Contraste ser, estar, haber — Cuándo usar es, está y hay.
import { slide, cards, pairs, ask, groups, gaps, write, order, errors } from "./u06-common.mjs";

export default {
  lesson: "f787fc8c-59c1-4c59-901e-05b7f0935be5",
  pages: [
    slide("hay-esta-es", "Hay, está, es", [
      ["calle-martin", "### Hay\nEn la calle **hay** un hotel."],
      ["ubicacion-cerca", "### Está\nEl hotel **está** en la calle Mayor."],
      ["cosa-hotel", "### Es\nEl hotel **es** grande."],
    ], [["hay", "există, se află", "there is / there are"], ["está", "este, se află (unde?)", "is (where?)"], ["es", "este (cum? ce?)", "is (what? what like?)"], ["la calle", "strada", "the street"]]),
    slide("un-una", "Hay un…, hay una…, hay tres…", [
      ["cosa-museo", "### un\n**el** museo → Hay **un** museo."],
      ["cosa-playa", "### una\n**la** playa → Hay **una** playa."],
      ["cosas-hotel", "### tres\n**los** hoteles → Hay **tres** hoteles."],
    ], [["un", "un", "a / an (masculine)"], ["una", "o", "a / an (feminine)"], ["hay un museo", "există un muzeu", "there is a museum"], ["hay tres hoteles", "există trei hoteluri", "there are three hotels"]]),
    slide("donde-como", "¿Dónde está? ¿Cómo es?", [
      ["estar-en-madrid", "### ¿Dónde?\nPaula **está** en Madrid."],
      ["ser-alto", "### ¿Cómo?\nMartin **es** alto."],
      ["chica", "### ¿Qué?\nChica **es** una gata."],
    ], [["¿Dónde está?", "Unde este?", "Where is it?"], ["¿Cómo es?", "Cum este?", "What is it like?"], ["¿Qué es?", "Ce este?", "What is it?"]]),
    cards("di-la-frase", "Di la frase", [
      ["cosa-playa", "Hay una playa.", "¿Hay…?"], ["estar-en-barcelona", "Martin está en Barcelona.", "¿Dónde está Martin?"], ["ser-alto", "Martin es alto.", "¿Cómo es Martin?"],
      ["chica-salon", "Chica está en el salón.", "¿Dónde está Chica?"], ["cosas-hotel", "Hay tres hoteles.", "¿Cuántos hoteles hay?"], ["bandera-rumania", "Paula es de Rumanía.", "¿De dónde es Paula?"],
    ], [["¿Cuántos hay?", "Câți sunt?", "How many are there?"], ["¿De dónde es?", "De unde este?", "Where is she from?"]]),
    groups("un-o-una", "¿Un o una?", [["Hay un…", null, "museo", "hotel", "café", "taxi"], ["Hay una…", null, "playa", "estación", "casa", "calle"]], "¡Muy bien! El museo → un museo. La playa → una playa."),
    groups("hay-esta-o-es", "¿Hay, está o es?", [
      ["hay", null, "En la calle … un hotel.", "En la calle … dos cafés.", "En la casa … una terraza."],
      ["está", null, "Paula … en Madrid.", "Chica … en el salón.", "El hotel … en la calle Mayor."],
      ["es", null, "Martin … alto.", "Paula … profesora.", "Chica … una gata."],
    ], "Hay + un, una, dos… Está + en… Es + ¿cómo? o ¿qué?", { description: "¿Qué verbo falta? Arrastra cada frase a su verbo." }),
    ask("la-calle", "La calle del hotel", [
      [null, "### ¿Qué hay en la calle?", ["Hay un museo.", "Está un museo.", "Es un museo."], "Un museo: hay un museo."],
      [null, "### ¿Cuántos taxis hay?", ["Hay tres.", "Están tres.", "Hay dos."], "Uno, dos, tres: hay tres taxis."],
      [null, "### ¿Dónde está el museo?", ["Está en la calle.", "Hay en la calle.", "Es en la calle."], "¿Dónde? El museo está en la calle."],
      [null, "### ¿Hay una playa?", ["No, no hay playa.", "Sí, hay una playa.", "No, no está playa."], "En la calle hay un hotel, un museo y un café, pero no hay playa."],
    ], { top: "calle-martin", description: "Mira la calle y elige." }),
    gaps("la-palabra", "La palabra que falta", [
      ["cosa-playa", "En Barcelona ___ playa.", "hay una"], ["cosa-museo", "En la calle ___ museo.", "hay un"], ["estar-en-madrid", "Paula ___ Madrid.", "está en"],
      ["chica", "Chica ___ gata.", "es una"], ["ser-alto", "Martin ___ .", "es alto"], ["cosas-hotel", "En la ciudad ___ hoteles.", "hay tres"],
    ], "¡Genial! Hay una playa, Paula está en Madrid, Chica es una gata.", { vocab: [["la ciudad", "orașul", "the city"]] }),
    pairs("pregunta-respuesta", "Pregunta y respuesta", [
      ["¿Dónde está el hotel?", "Está en la calle Mayor."], ["¿Qué hay en la calle?", "Hay un hotel y un museo."], ["¿Cómo es el hotel?", "Es grande."], ["¿Cuántos taxis hay?", "Hay tres."], ["¿De dónde es Martin?", "Es de Rumanía."],
    ], "¿Dónde está? → Está en… ¿Qué hay? → Hay… ¿Cómo es? → Es…"),
    order("busco-un-hotel", "Busco un hotel", "ubicacion-pregunta", ["— Hola. ¿Hay un hotel en esta calle?", "— Sí, hay un hotel: el hotel Sol.", "— ¿Y cómo es?", "— Es pequeño y barato.", "— ¿Dónde está?", "— Está al final de la calle.", "— ¡Muchas gracias!"],
      "Primero, ¿hay un hotel? Después, ¿cómo es? Al final, ¿dónde está?", { vocab: [["Busco un hotel", "Caut un hotel", "I'm looking for a hotel"], ["al final de la calle", "la capătul străzii", "at the end of the street"], ["barato", "ieftin", "cheap"]] }),
    write("escribe", "Escribe: hay, está o es", [
      ["calle-martin", "En la calle ___ tres taxis.", ["hay"]], ["chica-cocina", "Chica ___ en la cocina.", ["está"]], ["bandera-rumania", "Martin ___ de Rumanía.", ["es"]],
      ["estar-en-barcelona", "Martin ___ en Barcelona.", ["está"]], ["casa-terraza", "En la casa ___ una terraza.", ["hay"]], ["paula", "Paula ___ simpática.", ["es"]],
    ], "«Está» tiene acento en la á. «Hay» se escribe con hache y con «y».", { description: "Mira el dibujo y escribe el verbo." }),
    errors("que-esta-mal", ["calle-martin", "estar-en-madrid"], ["Hay una playa en Barcelona", "Martin es alto", "El museo está en la calle Mayor"],
      { "En la calle está un hotel": "En la calle hay un hotel", "Paula es en Madrid": "Paula está en Madrid", "Hay un estación": "Hay una estación" }, "Hay un hotel, está en Madrid y una estación (la estación)."),
  ],
};

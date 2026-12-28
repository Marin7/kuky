// A1 · Unidad 2 (Mi casa es tu casa) · Lección 9: Día de la Hispanidad — El 12 de octubre: la historia y la fiesta en España.
import { img, btn, box, group, card, choice, blanks, drag, match, sort, classify, findErrors } from "../lib/blocks.mjs";

const blue = (w, o) => btn(w, { color: "blue", ...o });
const slate = (w, o) => btn(w, { color: "slate", size: "LARGE", ...o });
const ALT = {
  "hispanidad-colon": "Un hombre con sombrero y un mapa", "hispanidad-barcos": "Tres cosas grandes de madera en el agua", "hispanidad-barco": "Una cosa grande de madera en el agua",
  "hispanidad-ruta": "Un mapa: de España a América", "hispanidad-desfile": "Soldados en la calle y aviones en el cielo", "hispanidad-aviones": "Tres líneas de colores en el cielo",
  "hispanidad-flores": "Una montaña blanca y rosa delante de una iglesia grande", "hispanidad-descanso": "Paula y Chica en el parque", "hispanidad-calendario": "Un calendario",
  "realeza-rey": "Un hombre con barba y una corona", "bandera-espana": "Tela roja y amarilla", "cosa-avion": "Un vehículo blanco y rojo en el cielo",
};
const pic = (name) => img(name, ALT[name]);
const flip = (name, back) => card({ img: name, alt: ALT[name] }, back, { color: "red" });
const STORY = ["Colón está en España.", "Tiene tres barcos.", "Los barcos salen de España y viajan por el mar.", "El 12 de octubre de 1492, Colón llega a América."];

export default {
  lesson: "64e8f4e1-6ce9-4dae-9eda-c4569ab02b93",
  pages: [
    {
      key: "doce-octubre",
      title: "El 12 de octubre",
      description: "",
      slide: true,
      vocab: [
        ["el Día de la Hispanidad", "Ziua Hispanității", "Hispanic Day"], ["octubre", "octombrie", "October"], ["la fiesta", "sărbătoarea", "holiday / celebration"], ["la fiesta nacional", "ziua națională", "national day"],
        ["la gente", "lumea / oamenii", "people"], ["no trabaja", "nu lucrează", "does not work"],
      ],
      rows: [[img("hispanidad-calendario", "Un calendario: 12 de octubre"), "### Día de la Hispanidad\nEl **12 de octubre** es la fiesta nacional de España.\nMucha gente **no trabaja**.\nEn España y en América hablan **español**."]],
    },
    {
      key: "la-historia",
      title: "La historia: 1492",
      description: "",
      slide: true,
      vocab: [
        ["la historia", "istoria", "history"], ["Cristóbal Colón", "Cristofor Columb", "Christopher Columbus"], ["el barco", "corabia / vaporul", "ship"], ["viajar por el mar", "a călători pe mare", "to travel by sea"],
        ["salen de", "pleacă din", "they leave from"], ["llega a América", "ajunge în America", "he arrives in America"],
      ],
      rows: [
        [
          group([[pic("hispanidad-colon")], ["### Cristóbal Colón\nTiene tres barcos."]]),
          group([[pic("hispanidad-barcos")], ["### Tres barcos\nLa Pinta, la Niña y la Santa María."]]),
          group([[pic("hispanidad-ruta")], ["### 12 de octubre de 1492\nColón **llega a América**."]]),
        ],
        ["En América ya viven muchas personas, con sus idiomas y sus ciudades."],
      ],
    },
    {
      key: "la-fiesta",
      title: "La fiesta hoy",
      description: "",
      slide: true,
      vocab: [
        ["hoy", "astăzi", "today"], ["el desfile", "parada", "parade"], ["la flor / las flores", "floarea / florile", "flower / flowers"], ["la Virgen del Pilar", "Fecioara del Pilar", "Our Lady of the Pillar"], ["el parque", "parcul", "park"],
      ],
      rows: [
        [
          group([[pic("hispanidad-desfile")], ["### Madrid\nHay **desfile**, con el rey y muchos aviones."]]),
          group([[pic("hispanidad-flores")], ["### Zaragoza\nHay muchas **flores** para la Virgen del Pilar."]]),
          group([[pic("hispanidad-descanso")], ["### En casa o en el parque\nLa gente está con la familia y con amigos."]]),
        ],
      ],
    },
    {
      key: "palabras-fiesta",
      title: "Las palabras de la fiesta",
      description: "Mira el dibujo, di la palabra y gira la tarjeta.",
      rows: [
        [flip("hispanidad-barco", "el barco"), flip("hispanidad-desfile", "el desfile"), flip("hispanidad-flores", "las flores")],
        [flip("bandera-espana", "la bandera"), flip("realeza-rey", "el rey"), flip("cosa-avion", "el avión")],
      ],
    },
    {
      key: "une-fiesta",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        [pic("bandera-espana"), pic("hispanidad-flores"), pic("cosa-avion")],
        [pic("hispanidad-barco"), pic("realeza-rey"), pic("hispanidad-desfile")],
        [blue("el rey"), blue("el barco"), blue("la bandera"), blue("el desfile"), blue("las flores"), blue("el avión")],
        [match({ pairs: [["bandera-espana", "la bandera"], ["hispanidad-flores", "las flores"], ["cosa-avion", "el avión"], ["hispanidad-barco", "el barco"], ["realeza-rey", "el rey"], ["hispanidad-desfile", "el desfile"]], explanation: "¡Muy bien! Seis palabras para el 12 de octubre." })],
      ],
    },
    {
      key: "ordena-historia",
      title: "Ordena la historia",
      description: "Primero, Colón está en España. ¿Y después?",
      rows: [
        [pic("hispanidad-ruta")],
        ...[2, 3, 0, 1].map((i) => [STORY[i]]),
        [sort({ items: STORY, explanation: "España → tres barcos → el mar → América. ¡Perfecto!" })],
      ],
    },
    {
      key: "madrid-zaragoza",
      title: "¿Madrid o Zaragoza?",
      description: "¿Dónde está? Pon cada cosa en su ciudad.",
      rows: [
        [group([["### Madrid"]], { id: "g-m" }), group([["### Zaragoza"]], { id: "g-z" })],
        [blue("el desfile"), blue("las flores"), blue("el rey")],
        [blue("la Virgen del Pilar"), blue("los aviones")],
        [classify({ categories: [["g-m", "el desfile", "el rey", "los aviones"], ["g-z", "las flores", "la Virgen del Pilar"]], explanation: "El desfile está en Madrid; las flores del Pilar, en Zaragoza." })],
      ],
    },
    {
      key: "preguntas-fiesta",
      title: "¿Qué sabes?",
      description: "Lee y elige.",
      vocab: [["¿Qué día es…?", "Ce zi este…?", "What day is…?"], ["¿Cuántos barcos?", "Câte corăbii?", "How many ships?"]],
      rows: [
        ...choice("¿Qué día es la fiesta?", ["El 2 de octubre", "*El 12 de octubre", "El 20 de octubre"], "El Día de la Hispanidad es el 12 de octubre."),
        [pic("hispanidad-barcos")],
        ...choice("¿Cuántos barcos tiene Colón?", ["Dos", "*Tres", "Trece"], "Tres barcos: la Pinta, la Niña y la Santa María."),
        [pic("hispanidad-ruta")],
        ...choice("¿A dónde llega Colón?", ["A Rumanía", "A Italia", "*A América"], "Colón llega a América el 12 de octubre de 1492."),
        [pic("hispanidad-descanso")],
        ...choice("Es 12 de octubre. ¿Dónde está Paula?", ["*Está en el parque.", "Está en el trabajo.", "Está en el barco."], "¡Es fiesta! Paula está en el parque con Chica."),
      ],
    },
    {
      key: "colores-fiesta",
      title: "Los colores de la fiesta",
      description: "Arrastra el color. ¿-o, -a, -os o -as?",
      rows: [
        [
          group([[pic("bandera-espana")], [box("La bandera es amarilla y ___", { id: "c-1" })]]),
          group([[pic("hispanidad-flores")], [box("Las flores son rosas y ___", { id: "c-2" })]]),
        ],
        [
          group([[pic("hispanidad-barcos")], [box("Los barcos son ___", { id: "c-3" })]]),
          group([[pic("hispanidad-barco")], [box("El mar es ___", { id: "c-4" })]]),
        ],
        [group([[blue("blancas"), blue("azul"), blue("roja"), blue("rojo"), blue("marrones"), blue("blanco")]])],
        [
          drag({
            items: ["blancas", "azul", "roja", "rojo", "marrones", "blanco"],
            targets: [["c-1", "roja"], ["c-2", "blancas"], ["c-3", "marrones"], ["c-4", "azul"]],
            explanation: "La bandera roja, las flores blancas, los barcos marrones y el mar azul.",
          }),
        ],
      ],
    },
    {
      key: "martin-pregunta",
      title: "Martin pregunta",
      description: "Une la pregunta y la respuesta.",
      vocab: [["¿Qué hay en…?", "Ce este în…?", "What is there in…?"], ["¿Por qué?", "De ce?", "Why?"], ["porque", "pentru că", "because"]],
      rows: [
        [
          group([[blue("¿Qué día es hoy?")], [blue("¿Dónde está el desfile?")], [blue("¿Qué hay en Zaragoza?")], [blue("¿Quién está en el desfile?")], [blue("¿Por qué no trabajas hoy?")]]),
          group([[slate("Hay muchas flores.")], [slate("Porque es fiesta.")], [slate("Es el 12 de octubre.")], [slate("El rey.")], [slate("Está en Madrid.")]]),
        ],
        [
          match({
            pairs: [["¿Qué día es hoy?", "Es el 12 de octubre."], ["¿Dónde está el desfile?", "Está en Madrid."], ["¿Qué hay en Zaragoza?", "Hay muchas flores."], ["¿Quién está en el desfile?", "El rey."], ["¿Por qué no trabajas hoy?", "Porque es fiesta."]],
            explanation: "¡Genial! ¿Dónde? → en Madrid. ¿Quién? → el rey. ¿Por qué? → porque…",
          }),
        ],
      ],
    },
    {
      key: "escribe-fiesta",
      title: "Escribe la palabra",
      description: "Mira el dibujo y completa.",
      rows: [
        [
          group([[pic("hispanidad-barcos")], [box("tres b _ _ _ _ _", { id: "w-1" })]]),
          group([[pic("hispanidad-desfile")], [box("el d _ _ _ _ _ _", { id: "w-2" })]]),
          group([[pic("hispanidad-flores")], [box("las f _ _ _ _ _", { id: "w-3" })]]),
        ],
        [
          group([[pic("hispanidad-calendario")], [box("el 12 de o _ _ _ _ _ _", { id: "w-4" })]]),
          group([[pic("bandera-espana")], [box("la b _ _ _ _ _ _", { id: "w-5" })]]),
          group([[pic("realeza-rey")], [box("el r _ _", { id: "w-6" })]]),
        ],
        [blanks({ blanks: [["w-1", "barcos"], ["w-2", "desfile"], ["w-3", "flores"], ["w-4", "octubre"], ["w-5", "bandera"], ["w-6", "rey"]], explanation: "¡Muy bien! Los meses, como octubre, van con letra pequeña." })],
      ],
    },
    {
      key: "errores-fiesta",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("hispanidad-colon"), pic("hispanidad-desfile"), pic("hispanidad-flores")],
        [
          findErrors({
            prompt: "Toca las tres frases que están mal.",
            items: ["La fiesta es el 12 de octubre.", "Colón tiene cinco barcos.", "El desfile está en Madrid.", "Las flores están en Barcelona.", "Colón llega a Alemania.", "La bandera es roja y amarilla."],
            errors: { "Colón tiene cinco barcos.": "Colón tiene tres barcos.", "Las flores están en Barcelona.": "Las flores están en Zaragoza.", "Colón llega a Alemania.": "Colón llega a América." },
            explanation: "Tres barcos, Zaragoza y América. ¡Feliz Día de la Hispanidad!",
          }),
        ],
        [slate("La fiesta es el 12 de octubre."), slate("Colón tiene cinco barcos.")],
        [slate("El desfile está en Madrid."), slate("Las flores están en Barcelona.")],
        [slate("Colón llega a Alemania."), slate("La bandera es roja y amarilla.")],
      ],
    },
  ],
};

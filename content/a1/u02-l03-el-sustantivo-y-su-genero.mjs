// A1 · Unidad 2 (Mi casa es tu casa) · Lección 3: El sustantivo y su género — Personas, animales, cosas y lugares: ¿masculino o femenino?
import { img, btn, box, group, choice, drag, match, classify, blanks, findErrors } from "../lib/blocks.mjs";

// The alt text describes the picture without its word.
const ALT = {
  "gente-camarero": "Un hombre con un café y un zumo", "gente-camarera": "Una mujer con un café y un zumo",
  "gente-profesor": "Un hombre delante de una pizarra", "gente-profesora": "Paula delante de una pizarra",
  "gente-turista-el": "Un hombre en la playa con una cámara", "gente-turista-la": "Una mujer en la playa con una cámara",
  "gente-hombre": "Una persona con el pelo corto y camiseta azul", "gente-mujer": "Una persona con el pelo castaño y camiseta naranja",
  "familia-padre": "Una persona con bigote y camiseta azul", "familia-madre": "Una persona con el pelo castaño y camiseta roja",
  "animal-gato": "Un animal naranja con ojos verdes", "animal-gata": "Chica, gris y con ojos verdes", "animal-perro": "Un animal marrón con un collar rojo",
  "cosa-ciudad": "Muchos edificios, una calle y un coche", "cosa-universidad": "Un edificio grande con columnas y un birrete",
  "cosa-estacion": "Un tren y un reloj", "cosa-cancion": "Notas de música", "cosa-problema": "Un coche con una rueda rota",
  "cosa-idioma": "Cuatro saludos: ¡Hola!, Hello!, Ciao! y Bună!", "cosa-viaje": "Un avión y el mundo", "cosa-equipaje": "Tres maletas de colores",
  "cosa-maleta": "Equipaje rojo para viajar", "cosa-libro": "Un objeto verde con páginas", "cosa-llave": "Un objeto de metal para abrir puertas",
  "cosa-playa": "Mar, arena y sol", "cosa-museo": "Un edificio con columnas", "cosa-hotel": "Un edificio con muchas ventanas", "cosa-mapa": "Un papel con una ruta y una marca roja",
};
const pic = (name, caption) => img(name, ALT[name], caption ? { caption } : undefined);
const word = (w) => btn(w, { color: "blue" });
const slate = (w) => btn(w, { color: "slate", size: "LARGE" });
const kind = (title, name, w) => group([[`## ${title}`], [pic(name)], [`### ${w}`]]);
const couple = (title, m, f, wm, wf) => group([[`**${title}**`], [pic(m), pic(f)], [`### ${wm}`, `### ${wf}`]]);
const ending = (title, a, b, wa, wb) => group([[`## ${title}`], [pic(a), pic(b)], [`### ${wa}`, `### ${wb}`]]);

export default {
  lesson: "55170837-c696-4bb0-b9fa-95a655a5f3cd",
  pages: [
    {
      key: "que-es",
      title: "El sustantivo",
      description: "",
      slide: true,
      vocab: [
        ["el sustantivo", "substantivul", "noun"], ["la persona", "persoana", "person"], ["el animal", "animalul", "animal"],
        ["la cosa", "lucrul", "thing"], ["el lugar", "locul", "place"], ["la profesora", "profesoara", "teacher (female)"],
        ["el perro", "câinele", "dog"],
      ],
      rows: [
        ["Un **sustantivo** es el nombre de…"],
        [
          kind("Persona", "gente-profesora", "la profesora"), kind("Animal", "animal-perro", "el perro"),
          kind("Cosa", "cosa-maleta", "la maleta"), kind("Lugar", "cosa-playa", "la playa"),
        ],
      ],
    },
    {
      key: "cuatro-grupos",
      title: "¿Persona, animal, cosa o lugar?",
      description: "Pon cada dibujo en su grupo.",
      vocab: [["el camarero", "chelnerul", "waiter"], ["la turista", "turista", "tourist (female)"], ["el gato", "motanul / pisica", "cat"]],
      rows: [
        [
          group([["### Persona"]], { id: "g-persona" }), group([["### Animal"]], { id: "g-animal" }),
          group([["### Cosa"]], { id: "g-cosa" }), group([["### Lugar"]], { id: "g-lugar" }),
        ],
        [pic("cosa-llave", "la llave"), pic("gente-camarero", "el camarero"), pic("cosa-museo", "el museo"), pic("animal-gato", "el gato")],
        [pic("cosa-hotel", "el hotel"), pic("animal-perro", "el perro"), pic("gente-turista-la", "la turista"), pic("cosa-libro", "el libro")],
        [
          classify({
            prompt: "¿Qué es?",
            categories: [
              ["g-persona", "gente-camarero", "gente-turista-la"], ["g-animal", "animal-gato", "animal-perro"],
              ["g-cosa", "cosa-llave", "cosa-libro"], ["g-lugar", "cosa-museo", "cosa-hotel"],
            ],
            explanation: "¡Muy bien! Personas, animales, cosas y lugares: todos son sustantivos.",
          }),
        ],
      ],
    },
    {
      key: "no-es-sustantivo",
      title: "¿Qué palabra es diferente?",
      description: "Elige la palabra que no es un sustantivo.",
      rows: [
        ["Con un sustantivo usamos **el** o **la**: **el** libro, **la** casa."],
        ...choice("1. ¿Qué palabra no es un sustantivo?", ["maleta", "*contento", "hotel"], "«Contento» dice cómo está Martin. La maleta y el hotel son sustantivos."),
        ...choice("2. ¿Qué palabra no es un sustantivo?", ["*tengo", "gato", "llave"], "«Tengo» es un verbo: tengo 32 años. El gato y la llave son sustantivos."),
        ...choice("3. ¿Qué palabra no es un sustantivo?", ["abuela", "playa", "*hola"], "«Hola» es un saludo. La abuela y la playa son sustantivos."),
      ],
    },
    {
      key: "personas",
      title: "Personas y animales",
      description: "",
      slide: true,
      vocab: [
        ["el camarero / la camarera", "chelnerul / chelnerița", "waiter / waitress"], ["el profesor / la profesora", "profesorul / profesoara", "teacher (male / female)"],
        ["el turista / la turista", "turistul / turista", "tourist (male / female)"], ["el hombre", "bărbatul", "man"], ["la mujer", "femeia", "woman"],
        ["igual", "la fel", "the same"],
      ],
      rows: [
        [
          couple("-o → -a", "gente-camarero", "gente-camarera", "el camarer**o**", "la camarer**a**"),
          couple("-or → -ora", "gente-profesor", "gente-profesora", "el profes**or**", "la profes**ora**"),
        ],
        [
          couple("-ista = igual", "gente-turista-el", "gente-turista-la", "**el** turista", "**la** turista"),
          couple("Dos palabras diferentes", "gente-hombre", "gente-mujer", "el **hombre**", "la **mujer**"),
        ],
      ],
    },
    {
      key: "une-personas",
      title: "Une el dibujo y la palabra",
      description: "Haz clic en un dibujo y después en su palabra.",
      rows: [
        [pic("gente-turista-el"), pic("gente-camarera"), pic("gente-mujer")],
        [pic("gente-profesor"), pic("gente-turista-la"), pic("gente-hombre")],
        [word("la mujer"), word("el profesor"), word("la turista")],
        [word("el hombre"), word("el turista"), word("la camarera")],
        [
          match({
            pairs: [
              ["gente-turista-el", "el turista"], ["gente-camarera", "la camarera"], ["gente-mujer", "la mujer"],
              ["gente-profesor", "el profesor"], ["gente-turista-la", "la turista"], ["gente-hombre", "el hombre"],
            ],
            explanation: "¡Genial! «Turista» es igual para los dos: el turista y la turista.",
          }),
        ],
      ],
    },
    {
      key: "escribe-femenino",
      title: "Escribe el femenino",
      description: "Mira el dibujo y escribe las dos palabras: la hermana, la prima…",
      rows: [
        ...[
          [["animal-gata", "el gato"], ["gente-camarera", "el camarero"], ["gente-profesora", "el profesor"]],
          [["gente-turista-la", "el turista"], ["gente-mujer", "el hombre"], ["familia-madre", "el padre"]],
        ].map((row) => row.map(([x, w]) => group([[pic(x)], [box(`${w} → ___`, { id: `f-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["f-animal-gata", "la gata"], ["f-gente-camarera", "la camarera"], ["f-gente-profesora", "la profesora"],
              ["f-gente-turista-la", "la turista"], ["f-gente-mujer", "la mujer"], ["f-familia-madre", "la madre"],
            ],
            explanation: "¡Perfecto! El hombre y la mujer, el padre y la madre son palabras diferentes.",
          }),
        ],
      ],
    },
    {
      key: "finales",
      title: "Mira el final de la palabra",
      description: "",
      slide: true,
      vocab: [
        ["la estación", "gara / stația", "station"], ["la canción", "cântecul", "song"], ["la ciudad", "orașul", "city"], ["la universidad", "universitatea", "university"],
        ["el problema", "problema", "problem"], ["el idioma", "limba (vorbită)", "language"], ["el viaje", "călătoria", "trip"], ["el equipaje", "bagajul", "luggage"],
      ],
      rows: [
        [
          ending("La … -ción", "cosa-estacion", "cosa-cancion", "la esta**ción**", "la can**ción**"),
          ending("La … -dad", "cosa-ciudad", "cosa-universidad", "la ciu**dad**", "la universi**dad**"),
        ],
        [
          ending("El … -ma", "cosa-problema", "cosa-idioma", "el proble**ma**", "el idio**ma**"),
          ending("El … -aje", "cosa-viaje", "cosa-equipaje", "el vi**aje**", "el equip**aje**"),
        ],
      ],
    },
    {
      key: "arrastra-palabra",
      title: "¿Qué palabra es?",
      description: "Arrastra las palabras a su dibujo.",
      rows: [
        ...[["cosa-idioma", "cosa-ciudad", "cosa-equipaje"], ["cosa-cancion", "cosa-problema", "cosa-estacion"]]
          .map((row) => row.map((x) => group([[pic(x)], [box("", { id: `p-${x}` })]]))),
        [group([
          [word("la estación"), word("la problema"), word("el equipaje"), word("la ciudad")],
          [word("el idioma"), word("la canción"), word("el ciudad"), word("el problema")],
        ])],
        [
          drag({
            items: ["la estación", "la problema", "el equipaje", "la ciudad", "el idioma", "la canción", "el ciudad", "el problema"],
            targets: [
              ["p-cosa-idioma", "el idioma"], ["p-cosa-ciudad", "la ciudad"], ["p-cosa-equipaje", "el equipaje"],
              ["p-cosa-cancion", "la canción"], ["p-cosa-problema", "el problema"], ["p-cosa-estacion", "la estación"],
            ],
            explanation: "¡Muy bien! Problema e idioma terminan en -ma: son masculinas.",
          }),
        ],
      ],
    },
    {
      key: "palabras-nuevas",
      title: "Palabras nuevas: ¿el o la?",
      description: "Mira el final de la palabra y arrastra.",
      vocab: [
        ["la información", "informația", "information"], ["la conversación", "conversația", "conversation"], ["la nacionalidad", "naționalitatea", "nationality"],
        ["la actividad", "activitatea", "activity"], ["el programa", "programul", "programme"], ["el clima", "clima", "climate"],
        ["el garaje", "garajul", "garage"], ["el masaje", "masajul", "massage"],
      ],
      rows: [
        [group([["### El"], ["-ma · -aje"]], { id: "n-el" }), group([["### La"], ["-ción · -dad"]], { id: "n-la" })],
        [word("información"), word("programa"), word("garaje"), word("nacionalidad")],
        [word("clima"), word("actividad"), word("conversación"), word("masaje")],
        [
          classify({
            prompt: "¿El o la?",
            categories: [["n-el", "programa", "garaje", "clima", "masaje"], ["n-la", "información", "nacionalidad", "actividad", "conversación"]],
            explanation: "¡Genial! El final de la palabra te ayuda: -ma y -aje con «el», -ción y -dad con «la».",
          }),
        ],
      ],
    },
    {
      key: "escribe-palabra",
      title: "Escribe la palabra",
      description: "Mira el dibujo y escribe las dos palabras: el hotel, la playa…",
      rows: [
        ...[["cosa-ciudad", "cosa-viaje", "cosa-universidad"], ["cosa-estacion", "cosa-problema", "cosa-mapa"]]
          .map((row) => row.map((x) => group([[pic(x)], [box("___", { id: `e-${x}` })]]))),
        [
          blanks({
            blanks: [
              ["e-cosa-ciudad", "la ciudad"], ["e-cosa-viaje", "el viaje"], ["e-cosa-universidad", "la universidad"],
              ["e-cosa-estacion", "la estación"], ["e-cosa-problema", "el problema"], ["e-cosa-mapa", "el mapa"],
            ],
            explanation: "¡Perfecto! «Estación» lleva tilde en la o.",
          }),
        ],
      ],
    },
    {
      key: "que-esta-mal",
      title: "¿Qué está mal?",
      description: "",
      rows: [
        [pic("cosa-idioma"), pic("cosa-viaje"), pic("cosa-ciudad"), pic("gente-turista-el")],
        [
          findErrors({
            prompt: "Toca las tres palabras que están mal.",
            items: ["la idioma", "la mujer", "el viaje", "el ciudad", "el turista", "la canción", "la equipaje", "la profesora"],
            errors: { "la idioma": "el idioma", "el ciudad": "la ciudad", "la equipaje": "el equipaje" },
            explanation: "Idioma (-ma) y equipaje (-aje) son masculinas. Ciudad (-dad) es femenina.",
          }),
        ],
        ["la idioma", "la mujer", "el viaje", "el ciudad"].map(slate),
        ["el turista", "la canción", "la equipaje", "la profesora"].map(slate),
      ],
    },
  ],
};
